$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

# Always rebuild before starting so a previously packaged GET-only API cannot
# keep serving stale classes after the checkout endpoint has changed.
mvn -q -DskipTests package
if ($LASTEXITCODE -ne 0) {
    throw 'The Java API build failed. Fix the Maven errors before starting the server.'
}

$classes = Join-Path $repoRoot 'target\classes'
$libraries = Join-Path $repoRoot 'target\laundry-management-system\WEB-INF\lib'
$mainClass = Join-Path $classes 'com\beruangemas\laundrymanagementsystem\dev\LocalApiServer.class'

if (-not (Test-Path -LiteralPath $mainClass) -or -not (Test-Path -LiteralPath $libraries)) {
    throw 'Build the project first with: mvn -DskipTests package'
}

$classpath = "$classes;$libraries\*"
java --add-modules jdk.httpserver -cp $classpath com.beruangemas.laundrymanagementsystem.dev.LocalApiServer
