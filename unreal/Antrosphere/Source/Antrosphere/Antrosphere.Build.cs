using UnrealBuildTool;

public class Antrosphere : ModuleRules
{
	public Antrosphere(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "UMG", "Slate", "SlateCore", "Json", "ProceduralMeshComponent", "RHI", "CesiumRuntime" });
	}
}
