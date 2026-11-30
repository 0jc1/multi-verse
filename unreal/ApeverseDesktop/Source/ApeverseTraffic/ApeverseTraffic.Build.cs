using UnrealBuildTool;

public class ApeverseTraffic : ModuleRules
{
	public ApeverseTraffic(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "ApeverseWorldData" });
		PrivateDependencyModuleNames.AddRange(new string[] {  });
	}
}
