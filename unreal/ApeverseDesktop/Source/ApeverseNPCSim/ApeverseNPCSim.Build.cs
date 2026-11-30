using UnrealBuildTool;

public class ApeverseNPCSim : ModuleRules
{
	public ApeverseNPCSim(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "ApeverseWorldData" });
		PrivateDependencyModuleNames.AddRange(new string[] {  });
	}
}
