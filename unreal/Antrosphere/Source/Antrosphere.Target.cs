using UnrealBuildTool;

public class AntrosphereTarget : TargetRules
{
	public AntrosphereTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("Antrosphere");
	}
}
