import { execFileSync } from 'node:child_process';

const marker = Buffer.from('DP1');
const powershell = `
  Add-Type -AssemblyName System.Security
  $value = [Console]::In.ReadToEnd()
  $bytes = [Convert]::FromBase64String($value)
  $protected = [System.Security.Cryptography.ProtectedData]::Protect(
    $bytes, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser)
  [Console]::Out.Write([Convert]::ToBase64String($protected))
`;

function invoke(data, method) {
  const output = execFileSync('powershell.exe', [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
    method === 'protect' ? powershell : powershell.replace('Protect(', 'Unprotect(')
  ], { input: Buffer.from(data).toString('base64'), encoding: 'utf8', windowsHide: true });
  return Buffer.from(output.trim(), 'base64');
}

export function createCredentialProtection(platform = process.platform) {
  if (platform !== 'win32') return { mode: 'aes-256-gcm', protect: value => value, unprotect: value => value };
  return {
    mode: 'windows-dpapi-current-user',
    protect(value) { return Buffer.concat([marker, invoke(value, 'protect')]); },
    unprotect(value) {
      const bytes = Buffer.from(value);
      return bytes.subarray(0, marker.length).equals(marker) ? invoke(bytes.subarray(marker.length), 'unprotect') : bytes;
    }
  };
}
