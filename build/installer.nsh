; Uninstalling leaves nothing of the app behind; an update keeps everything. Its folder in AppData\Roaming is deleted by
; deleteAppDataOnUninstall (electron-builder.yml). The office folders belong to the user and are never touched.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ; Downloaded updates.
    RMDir /r "$LOCALAPPDATA\${APP_PACKAGE_NAME}-updater"
    ; "Start when the computer starts", written by the app itself, and what Windows keeps about it.
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "${APP_ID}"
    ; Notifications: the choice in the Windows settings, and the entries by which a click on one finds this program.
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\${APP_ID}"
    StrCpy $R1 0
    ${do}
      EnumRegKey $R2 HKCU "Software\Classes\CLSID" $R1
      ${if} $R2 == ""
        ${exitDo}
      ${endIf}
      ReadRegStr $R3 HKCU "Software\Classes\CLSID\$R2\LocalServer32" ""
      ${if} $R3 == "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
        ClearErrors
        DeleteRegKey HKCU "Software\Classes\CLSID\$R2"
        ${if} ${Errors}
          IntOp $R1 $R1 + 1
        ${endIf}
      ${else}
        IntOp $R1 $R1 + 1
      ${endIf}
    ${loop}
  ${endIf}
!macroend
