$name = Read-Host 'Operator account'
$key = Read-Host 'Operator key' -AsSecureString
$operation = Read-Host 'Operation (metrics or cleanup)'
$payload = @{ operator=$name; key=[System.Net.NetworkCredential]::new('', $key).Password; operation=$operation } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:4175/api/maintenance' -ContentType 'application/json' -Body $payload

