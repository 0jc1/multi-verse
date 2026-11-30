using UnrealBuildTool;

public class ApeverseDesktop : ModuleRules
{
	public ApeverseDesktop(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "ChaosVehicles", "PhysicsCore", "ApeverseWorldData", "ApeverseNPCSim", "ApeverseTraffic", "ApeverseEconomy", "ApeverseSave" });
		PrivateDependencyModuleNames.AddRange(new string[] { "UMG", "Slate", "SlateCore" });
	}
}
