import os
from backend.models import FolderNode

KNOWN_PATTERNS = {
    'steam': {
        'indicators': ['steamapps', 'common'],
        'category': 'games',
        'movability': 0.9,
        'action': 'move'
    },
    'epic_games': {
        'indicators': ['Epic Games', 'UnrealEngine'],
        'category': 'games',
        'movability': 0.8,
        'action': 'move'
    },
    'node_modules': {
        'indicators': ['node_modules'],
        'category': 'dev_dependencies',
        'movability': 0.0,
        'action': 'delete' # Usually safe to delete and reinstall
    },
    'git': {
        'indicators': ['.git'],
        'category': 'dev_project',
        'movability': 0.7,
        'action': 'move'
    },
    'temp': {
        'indicators': ['Temp', 'tmp', 'Cache', 'caches'],
        'category': 'junk',
        'movability': 0.0,
        'action': 'delete'
    },
    'downloads': {
        'indicators': ['Downloads'],
        'category': 'media',
        'movability': 1.0,
        'action': 'move'
    }
}

def categorize_folder(node: FolderNode):
    path_lower = node.path.lower()
    name_lower = node.name.lower()
    
    for key, pattern in KNOWN_PATTERNS.items():
        for indicator in pattern['indicators']:
            if indicator.lower() in path_lower:
                node.category = pattern['category']
                node.movability_score = pattern['movability']
                return
                
    # Basic heuristics
    if node.file_types.images + node.file_types.videos > node.file_count * 0.7:
        node.category = 'media'
        node.movability_score = 1.0
    elif node.file_types.code > node.file_count * 0.5:
        node.category = 'dev_project'
        node.movability_score = 0.8
    else:
        node.category = 'other'
        node.movability_score = 0.5
