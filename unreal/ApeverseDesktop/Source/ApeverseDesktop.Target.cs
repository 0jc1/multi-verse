using UnrealBuildTool;

public class ApeverseDesktopTarget : TargetRules
{
	public ApeverseDesktopTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.AddRange(new string[] { "ApeverseDesktop", "ApeverseWorldData", "ApeverseNPCSim", "ApeverseTraffic", "ApeverseEconomy", "ApeverseSave" });
	}
}
