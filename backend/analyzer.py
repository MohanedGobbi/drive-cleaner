import json
from google import genai
from google.genai import types
from backend.models import FolderNode, Recommendation
from backend.config import config

class GeminiAnalyzer:
    def __init__(self):
        self.api_key = config.GEMINI_API_KEY
        if self.api_key:
            self.client = genai.Client(api_key=self.api_key)
        else:
            self.client = None

    async def analyze(self, folder_tree: FolderNode, drive_info: dict) -> list[Recommendation]:
        if not self.client:
            raise ValueError("GEMINI_API_KEY not configured in .env")

        # Flatten top level directories for analysis to save tokens
        folders_to_analyze = []
        for child in folder_tree.children:
            if child.size > 100 * 1024 * 1024: # Only analyze > 100MB
                folders_to_analyze.append({
                    "path": child.path,
                    "size_mb": child.size // (1024 * 1024),
                    "file_count": child.file_count,
                    "category": child.category
                })

        prompt = f"""
        You are an expert Windows disk space analyzer. I will provide a list of large folders and current drive information.
        Your goal is to recommend which folders to move to another drive, which to safely delete (send to recycle bin), and which to leave alone.
        
        Drives: {json.dumps(drive_info)}
        
        Folders:
        {json.dumps(folders_to_analyze[:30])} # Limit to top 30 to stay within prompt limits
        
        Return a JSON array of recommendation objects with these exact keys:
        - action: "move", "delete", "keep"
        - path: The exact folder path
        - size: The size in MB (number)
        - reason: A short natural language explanation of why this action is recommended and if it's safe.
        - risk_level: "low", "medium", "high"
        - priority_score: 0.0 to 1.0, where 1.0 is highest priority (greatest safe space savings)
        """

        response = self.client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        
        try:
            results = json.loads(response.text)
            recommendations = []
            for r in results:
                # Convert size back to bytes
                r['size'] = r['size'] * 1024 * 1024
                recommendations.append(Recommendation(**r))
            return recommendations
        except Exception as e:
            raise RuntimeError(f"Failed to parse Gemini response: {e}\nResponse: {response.text}")
