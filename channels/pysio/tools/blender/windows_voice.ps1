# Speaks the lines of a list with the voices that are built into Windows: free, offline, only to try out the timing.
# windows_voice.ps1 LIST.json   LIST: [{"voice": "Katja", "ssml": "<speak ...>", "out": "C:/.../02-1.wav"}, ...]
param([string]$list)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq "IAsyncOperation``1" })[0]
function Wait-Result($op, $type) {
    $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
    $task.Wait() | Out-Null
    $task.Result
}
$speaker = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
foreach ($line in (Get-Content -LiteralPath $list -Raw -Encoding UTF8 | ConvertFrom-Json)) {
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$($line.voice)*" } | Select-Object -First 1
    if (-not $voice) { throw "Windows has no voice called $($line.voice)" }
    $speaker.Voice = $voice
    $stream = Wait-Result ($speaker.SynthesizeSsmlToStreamAsync($line.ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    Wait-Result ($reader.LoadAsync([uint32]$stream.Size)) ([uint32]) | Out-Null
    $bytes = New-Object byte[] ([int]$stream.Size)
    $reader.ReadBytes($bytes)
    [IO.File]::WriteAllBytes($line.out, $bytes)
}
