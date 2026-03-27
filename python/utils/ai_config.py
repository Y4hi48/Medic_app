import os
import json
import hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Optional, Dict, Any
import binascii

class AIConfigManager:
    def __init__(self):
        self.db_url = os.getenv('DATABASE_URL')
        self.encryption_key = os.getenv('MODEL_CONFIG_ENCRYPTION_KEY')
        if not self.encryption_key:
            raise ValueError("MODEL_CONFIG_ENCRYPTION_KEY environment variable is required")
        
        # Hash the key to ensure it's always 32 bytes (256 bits)
        self.key = hashlib.sha256(self.encryption_key.encode()).digest()
        self.aesgcm = AESGCM(self.key)

    def _get_db_connection(self):
        return psycopg2.connect(self.db_url, cursor_factory=RealDictCursor)

    def _decrypt_key(self, encrypted_json: str) -> str:
        data = json.loads(encrypted_json)
        # Convert hex strings back to bytes
        encrypted_data = binascii.unhexlify(data['encryptedData'].encode())
        iv = binascii.unhexlify(data['iv'].encode())
        tag = binascii.unhexlify(data['tag'].encode())
        
        # Combine encrypted data and tag as expected by AESGCM
        ciphertext_and_tag = encrypted_data + tag
        
        # Decrypt the data
        try:
            decrypted = self.aesgcm.decrypt(iv, ciphertext_and_tag, None)
            return decrypted.decode()
        except Exception as e:
            raise ValueError(f"Decryption failed: {str(e)}")

    def get_active_config(self) -> Optional[Dict[str, Any]]:
        """Get the currently active AI model configuration."""
        with self._get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id, "providerName", "modelName", "apiKeyEncrypted", "isActive"
                    FROM "AIProviderConfig"
                    WHERE "isActive" = true
                    LIMIT 1
                """)
                result = cur.fetchone()

                if not result:
                    return None

                # Convert to dict and decrypt the API key
                config = dict(result)
                # Convert camelCase keys to snake_case for Python
                config['provider_name'] = config.pop('providerName')
                config['model_name'] = config.pop('modelName')
                config['api_key'] = self._decrypt_key(config.pop('apiKeyEncrypted'))
                config['is_active'] = config.pop('isActive')
                return config

# Usage example:
# config_manager = AIConfigManager()
# active_config = config_manager.get_active_config()
# if active_config:
#     provider = active_config['provider_name']
#     model = active_config['model_name']
#     api_key = active_config['api_key'] 