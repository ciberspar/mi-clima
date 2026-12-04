#define AppName "Clima G"
#define AppVersion GetEnv("CLIMA_G_APP_VERSION")
#define SourceExe GetEnv("CLIMA_G_SOURCE_EXE")
#define OutputDirectory GetEnv("CLIMA_G_OUTPUT_DIR")

[Setup]
AppId={{com.climag.desktop}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Clima G
DefaultDirName={localappdata}\Programs\Clima G
DefaultGroupName=Clima G
OutputDir={#OutputDirectory}
OutputBaseFilename=clima-g-setup-x64-v{#AppVersion}
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=lowest
WizardStyle=modern
UninstallDisplayName=Clima G
UninstallDisplayIcon={app}\clima-g.exe
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear un acceso directo en el escritorio"; GroupDescription: "Accesos directos:"

[Files]
Source: "{#SourceExe}"; DestDir: "{app}"; DestName: "clima-g.exe"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Clima G"; Filename: "{app}\clima-g.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\Clima G"; Filename: "{app}\clima-g.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\clima-g.exe"; Description: "Iniciar Clima G"; Flags: postinstall nowait skipifsilent
