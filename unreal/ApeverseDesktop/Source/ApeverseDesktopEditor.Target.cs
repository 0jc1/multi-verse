using UnrealBuildTool;

public class ApeverseDesktopEditorTarget : TargetRules
{
	public ApeverseDesktopEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.AddRange(new string[] { "ApeverseDesktop", "ApeverseWorldData", "ApeverseNPCSim", "ApeverseTraffic", "ApeverseEconomy", "ApeverseSave" });
	}
}
