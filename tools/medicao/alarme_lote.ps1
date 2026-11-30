# Alarme do lote de captura (B6, fase 4): espera o fim do lote no navegador
# (a linha FIM ou ERRO em material/medicao/b6p4-lote.log), toca um alarme e
# abre um aviso na tela. Uso: powershell -ExecutionPolicy Bypass -File tools\medicao\alarme_lote.ps1

$log = Join-Path $PSScriptRoot '..\..\material\medicao\b6p4-lote.log'
$visto = 0
Write-Host 'Esperando o lote de captura terminar...'
while ($true) {
  if (Test-Path $log) {
    $linhas = Get-Content $log -Encoding UTF8
    if ($linhas.Count -gt $visto) {
      $linhas[$visto..($linhas.Count - 1)] | ForEach-Object { Write-Host $_ }
      $visto = $linhas.Count
    }
    $texto = $linhas -join "`n"
    # Só a linha final do lote: "hh:mm:ss FIM" ou "hh:mm:ss ERRO ..." (com
    # maiúsculas; -cmatch, porque -match ignora a caixa e "erro 610809" casaria).
    if ($texto -cmatch '(?m)^\S+ (FIM\s*$|ERRO )') { break }
  }
  Start-Sleep -Seconds 15
}

$deuErro = $texto -cmatch '(?m)^\S+ ERRO '
for ($i = 0; $i -lt 6; $i++) {
  [System.Media.SystemSounds]::Exclamation.Play()
  [console]::beep(880, 300)
  [console]::beep(660, 300)
  Start-Sleep -Milliseconds 400
}
Add-Type -AssemblyName PresentationFramework
$titulo = if ($deuErro) { 'Lote de captura: ERRO' } else { 'Lote de captura terminou' }
[System.Windows.MessageBox]::Show(($linhas | Select-Object -Last 8) -join "`n", $titulo) | Out-Null
