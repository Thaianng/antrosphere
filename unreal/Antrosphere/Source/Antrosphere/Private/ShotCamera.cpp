#include "ShotCamera.h"
#include "ExplorerPawn.h"
#include "Universe.h"
#include "Camera/CameraComponent.h"
#include "EngineUtils.h"
#include "Misc/CommandLine.h"

AShotCamera::AShotCamera()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.bTickEvenWhenPaused = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	RootComponent = Camera;
	AExplorerPawn::SetupCamera(Camera);   // the explorer's physical exposure, so the meter's EV100 means the same here
}

void AShotCamera::BeginPlay()
{
	Super::BeginPlay();
	// -ShotPath=<file> overrides the level's path (re-render another path with the same level)
	FString Override;
	if (FParse::Value(FCommandLine::Get(), TEXT("ShotPath="), Override)) PathFile = Override;
	if (!Path.Load(FCameraPath::Resolve(PathFile)))
	{
		UE_LOG(LogTemp, Error, TEXT("ShotCamera: cannot read path %s"), *FCameraPath::Resolve(PathFile));
	}
	else
	{
		UE_LOG(LogTemp, Display, TEXT("ShotCamera: %s, %d keys, %.2f s"), *PathFile, Path.Keys.Num(), Path.Duration());
	}
	for (TActorIterator<AUniverse> It(GetWorld()); It; ++It) { Universe = *It; break; }
	if (!Universe) Universe = GetWorld()->SpawnActor<AUniverse>();
}

void AShotCamera::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	if (!Universe || Path.Keys.Num() == 0) return;
	const FPathView V = Path.Apply(Universe, PathSeconds, OutputWidth, DeltaSeconds, ExposureOffsetEV);
	SetActorLocation(FVector::ZeroVector);
	SetActorRotation(V.Rot);
	Camera->SetFieldOfView(float(V.Fov));
	Camera->PostProcessSettings.AutoExposureBias = float(AExplorerPawn::BaseEV - V.EV100);
	if (FMath::FloorToInt(PathSeconds) != FMath::FloorToInt(LastLogged))
	{
		UE_LOG(LogTemp, Display, TEXT("ShotCamera t %.2f s: focus %d, %.4g km, EV100 %.2f"), PathSeconds, V.Focus, V.RelKm.Size(), V.EV100);
		LastLogged = PathSeconds;
	}
}
