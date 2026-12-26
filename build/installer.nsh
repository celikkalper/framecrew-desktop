; "Start when the computer starts" is written by the app itself, so the uninstaller takes it back. An update keeps it.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.celikkalper.framecrew-desktop"
  ${endIf}
!macroend
