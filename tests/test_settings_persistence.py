import sys
sys.path.insert(0, '.')

from backend.config_store import readConfig, writeConfig, getGoogleConfig
import tempfile
import os

print("Testing config store persistence...")

with tempfile.TemporaryDirectory() as tmpdir:
    os.environ['APP_CONFIG_SECRET'] = 'test-secret-key-32-chars-long!!'
    
    config = writeConfig({ 'test_key': 'test_value', 'number': 42 })
    assert config['test_key'] == 'test_value'
    assert config['number'] == 42
    print("Write/read test passed")
    
    google = getGoogleConfig()
    assert 'clientId' in google
    assert 'clientSecret' in google
    assert 'refreshToken' in google
    assert 'folderId' in google
    print("Google config test passed")
    
    merged = writeConfig({ 'another_key': 'merged' })
    assert merged['test_key'] == 'test_value'
    assert merged['another_key'] == 'merged'
    print("Merge test passed")

print("All config store tests passed!")