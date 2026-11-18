// On-screen text for the explorer: body labels, the simulation clock (Vietnam time) and the key help, in Vietnamese.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "GameFramework/GameModeBase.h"
#include "ExplorerHUD.generated.h"

UCLASS()
class ANTROSPHERE_API AExplorerHUD : public AHUD
{
	GENERATED_BODY()
public:
	virtual void DrawHUD() override;

	UPROPERTY(EditAnywhere, Category = "HUD")
	bool bShowHelp = true;
};

UCLASS()
class ANTROSPHERE_API AExplorerGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	AExplorerGameMode();
};
