<#
Gera o build Android do Mapill no EAS, com um comando.

    .\scripts\gerar-build-android.ps1              # AAB para a Play Store (perfil production)
    .\scripts\gerar-build-android.ps1 -Teste       # APK para instalar no celular (perfil preview)

Precisa de Node, Git e de uma conta Expo. Na primeira vez o `eas login` pede e-mail e senha: é a
única parte que não dá para automatizar.
#>
param([switch]$Teste)

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Falhar($mensagem) { Write-Host "ERRO: $mensagem" -ForegroundColor Red; exit 1 }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Falhar "Node não encontrado. Instale em https://nodejs.org" }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Falhar "Git não encontrado." }

Write-Host "1/4 Instalando dependências..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Falhar "npm install falhou." }

Write-Host "2/4 Conferindo o código (tsc)..." -ForegroundColor Cyan
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { Falhar "O TypeScript acusou erros. Corrija antes de gerar o build." }

Write-Host "3/4 Conferindo o login no Expo..." -ForegroundColor Cyan
npx --yes eas-cli whoami
if ($LASTEXITCODE -ne 0) {
    npx --yes eas-cli login
    if ($LASTEXITCODE -ne 0) { Falhar "Login no Expo não concluído." }
}

$perfil = if ($Teste) { "preview" } else { "production" }
Write-Host "4/4 Gerando o build Android (perfil $perfil). Leva de 10 a 20 minutos..." -ForegroundColor Cyan
npx --yes eas-cli build --platform android --profile $perfil
if ($LASTEXITCODE -ne 0) { Falhar "O build falhou. Leia a mensagem acima." }

Write-Host "Pronto. Baixe o arquivo pelo link que o EAS mostrou, ou em https://expo.dev." -ForegroundColor Green
