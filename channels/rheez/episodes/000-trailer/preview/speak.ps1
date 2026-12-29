# Speaks every line of lines.json with the free voice of Windows into assets/voice-<id>.wav
Add-Type -AssemblyName System.Speech
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($line in (Get-Content "$PSScriptRoot\lines.json" -Raw | ConvertFrom-Json)) {
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.SelectVoice('Microsoft Zira Desktop'); $s.Rate = $line.rate
  $s.SetOutputToWaveFile("$PSScriptRoot\assets\voice-$($line.id).wav", $format)
  $s.Speak($line.text); $s.Dispose()
}
