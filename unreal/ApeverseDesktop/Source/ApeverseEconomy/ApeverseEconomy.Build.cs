using UnrealBuildTool;

public class ApeverseEconomy : ModuleRules
{
	public ApeverseEconomy(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "ApeverseWorldData" });
		PrivateDependencyModuleNames.AddRange(new string[] { "Json" });
	}
}
