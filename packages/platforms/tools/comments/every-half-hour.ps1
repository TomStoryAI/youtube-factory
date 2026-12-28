# Lets Windows start the comment helper every 30 minutes, hidden, while you are signed in.
#   pwsh packages/platforms/tools/comments/every-half-hour.ps1          sets it up (again)
#   pwsh packages/platforms/tools/comments/every-half-hour.ps1 -Remove  takes it away
param([switch]$Remove, [string]$Node = (Get-Command node).Source)
$ErrorActionPreference = 'Stop'
$name = 'youtube-factory comment helper'
if ($Remove) { Unregister-ScheduledTask -TaskName $name -Confirm:$false; return }
$repo = (Resolve-Path "$PSScriptRoot\..\..\..\..").Path
$arguments = "--headless `"$Node`" `"$repo\node_modules\tsx\dist\cli.mjs`" `"$repo\packages\platforms\cli\comments-helper.ts`""
$action = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument $arguments -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(2) -RepetitionInterval (New-TimeSpan -Minutes 30)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 20)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Force `
  -Description 'Likes and answers viewers comments, see wiki/geld-verdienen.md' | Out-Null
Get-ScheduledTaskInfo -TaskName $name | Select-Object TaskName, NextRunTime
