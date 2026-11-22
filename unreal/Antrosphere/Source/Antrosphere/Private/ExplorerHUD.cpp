#include "ExplorerHUD.h"
#include "ExplorerPawn.h"
#include "Universe.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/Font.h"
#include "GameFramework/PlayerController.h"

namespace
{
	FString Distance(double Km)
	{
		constexpr double Ly = 9.4607304725808e12;
		if (Km >= 1e6 * Ly) return FString::Printf(TEXT("%.2f triệu năm ánh sáng"), Km / Ly / 1e6);
		if (Km >= 1000 * Ly) return FString::Printf(TEXT("%s năm ánh sáng"), *FText::AsNumber(FMath::RoundToInt64(Km / Ly / 100) * 100).ToString());
		if (Km >= 0.1 * Ly) return FString::Printf(TEXT("%.3g năm ánh sáng"), Km / Ly);
		if (Km >= 0.1 * 149597870.7) return FString::Printf(TEXT("%.2f AU"), Km / 149597870.7);
		if (Km >= 10000) return FString::Printf(TEXT("%s km"), *FText::AsNumber(FMath::RoundToInt64(Km)).ToString());
		if (Km >= 10) return FString::Printf(TEXT("%.0f km"), Km);
		return FString::Printf(TEXT("%.0f m"), Km * 1000);
	}

	FString Rate(double S)
	{
		if (S == 0) return TEXT("dừng");
		const double A = FMath::Abs(S);
		const TCHAR* Sign = S < 0 ? TEXT("−") : TEXT("");
		if (A >= 31557600) return FString::Printf(TEXT("%s%g năm/giây"), Sign, A / 31557600);
		if (A >= 2592000) return FString::Printf(TEXT("%s%g tháng/giây"), Sign, A / 2592000);
		if (A >= 604800) return FString::Printf(TEXT("%s%g tuần/giây"), Sign, A / 604800);
		if (A >= 86400) return FString::Printf(TEXT("%s%g ngày/giây"), Sign, A / 86400);
		if (A >= 3600) return FString::Printf(TEXT("%s%g giờ/giây"), Sign, A / 3600);
		if (A >= 60) return FString::Printf(TEXT("%s%g phút/giây"), Sign, A / 60);
		return FString::Printf(TEXT("%s%gx thời gian thực"), Sign, A);
	}
}

AExplorerGameMode::AExplorerGameMode()
{
	DefaultPawnClass = AExplorerPawn::StaticClass();
	HUDClass = AExplorerHUD::StaticClass();
}

void AExplorerHUD::DrawHUD()
{
	Super::DrawHUD();
	static const bool bNoHud = FParse::Param(FCommandLine::Get(), TEXT("NoHud"));   // clean stills (what F1 does by hand)
	if (bNoHud) return;
	APlayerController* PC = GetOwningPlayerController();
	const AExplorerPawn* Pawn = PC ? Cast<AExplorerPawn>(PC->GetPawn()) : nullptr;
	const AUniverse* U = Pawn ? Pawn->GetUniverse() : nullptr;
	if (!U || !Canvas) return;
	UFont* Small = GEngine->GetSmallFont();
	UFont* Big = GEngine->GetMediumFont();
	const TArray<FBody>& L = U->Catalog().Bodies();
	const int32 Focus = Pawn->FocusBody();

	// The Galaxy from outside: the Sun's place and the centre instead of the bodies, which have shrunk to one point.
	const bool bOutside = U->GalaxyWeight() > 0.5;
	if (bOutside)
	{
		const FVector SunKm = U->PositionsKm()[U->Catalog().Find("sun")];
		const bool bM87 = U->ActiveHole == 1;
		const TPair<FVector, FString> Marks[] = {{SunKm, TEXT("Mặt Trời (chúng ta ở đây)")}, {U->GalacticCentreKm(), TEXT("tâm Ngân Hà · Sgr A*")},
			{U->HoleCentreKm(), bM87 ? TEXT("M87* · tâm thiên hà M87") : TEXT("")}};
		for (const auto& M : Marks)
		{
			FVector2D S;
			if (M.Value.IsEmpty()) continue;
			if (!PC->ProjectWorldLocationToScreen(U->ToScene(M.Key), S)) continue;
			const FLinearColor C(0.75f, 0.85f, 1.f, 0.85f);
			DrawRect(C, S.X - 1.5f, S.Y - 1.5f, 3, 3);
			DrawText(M.Value, C, S.X + 7, S.Y - 8, Small, 1.0f);
		}
		// the S-stars and the nuclear cluster's named (IRS) stars, from within ~2 pc and outside the hole's strong lensing
		// (labels sit at the unlensed places); "độ sâu ước lượng": the distance along our line of sight is a statistical draw
		const double Rg = (Pawn->CameraKm() - U->GalacticCentreKm()).Size() / U->SgrARgKm();
		if (!bM87 && Rg > 3e4 && Rg < 1e7)
		{
			TArray<FVector2D> Taken;
			auto Mark = [&](const FVector& PosRg, const FString& Text)
			{
				FVector2D S;
				const FVector Km = U->GalacticCentreKm() + U->GalacticToEcliptic(PosRg) * U->SgrARgKm();
				if (!PC->ProjectWorldLocationToScreen(U->ToScene(Km), S)) return;
				for (const FVector2D& P : Taken) if (FVector2D::Distance(P, S) < 16) return;
				Taken.Add(S);
				const FLinearColor C(0.85f, 0.9f, 1.f, 0.7f);
				DrawText(Text, C, S.X + 9, S.Y - 8, Small, 0.9f);
			};
			for (int32 I = 0; I < U->SStarCount(); ++I) Mark(U->SStarRg(I), U->SStarId(I));
			for (int32 I = 0; I < U->NscStarCount(); ++I)
				if (U->NscStarName(I).StartsWith(TEXT("IRS")))
					Mark(U->NscStarRg(I), U->NscStarName(I) + (U->NscStarZIsStatistical(I) ? TEXT(" (độ sâu ước lượng)") : TEXT("")));
		}
	}

	// Labels: planets, dwarfs and the Sun always; moons and small bodies only once they separate from their parent.
	TArray<FVector2D> Placed;
	for (int32 I = 0; I < L.Num() && !bOutside; ++I)
	{
		FVector Loc;
		double R;
		FVector2D S;
		if (!U->Drawn(I, Loc, R) || !PC->ProjectWorldLocationToScreen(Loc, S)) continue;
		const FBody& B = L[I];
		// hidden behind a nearer body's disc
		bool bBehind = false;
		for (int32 J = 0; J < L.Num() && !bBehind; ++J)
		{
			FVector OL;
			double OR;
			if (J == I || !U->Drawn(J, OL, OR) || OL.Size() >= Loc.Size()) continue;
			const FVector Dir = Loc.GetSafeNormal();
			const double Along = FVector::DotProduct(OL, Dir);
			bBehind = Along > 0 && (OL - Dir * Along).Size() < OR;
		}
		if (bBehind) continue;
		if (B.Kind == EBodyKind::Moon || B.Kind == EBodyKind::Asteroid || B.Kind == EBodyKind::Comet)
		{
			FVector PL;
			double PR;
			FVector2D PS;
			const bool bNearParent = B.Parent != INDEX_NONE && U->Drawn(B.Parent, PL, PR) && PC->ProjectWorldLocationToScreen(PL, PS) && FVector2D::Distance(S, PS) < 40;
			if (bNearParent && I != Focus) continue;
			if (B.Kind != EBodyKind::Moon && I != Focus && Loc.Size() > 3e12) continue;   // keep the outer view clean
		}
		bool bCrowded = false;
		for (const FVector2D& P : Placed) bCrowded |= FVector2D::Distance(P, S) < 18;
		if (bCrowded && I != Focus) continue;
		Placed.Add(S);
		const FLinearColor C = I == Focus ? FLinearColor(1.f, 0.85f, 0.45f) : FLinearColor(0.75f, 0.85f, 1.f, 0.85f);
		DrawRect(C, S.X - 1.5f, S.Y - 1.5f, 3, 3);
		DrawText(B.NameVi, C, S.X + 7, S.Y - 8, Small, 1.0f);
	}

	// Clock (Vietnam time), speed, focus.
	const FDateTime Vn = U->SimUtc + FTimespan::FromHours(7);
	const FString Clock = FString::Printf(TEXT("%02d/%02d/%04d  %02d:%02d:%02d (giờ VN)"), Vn.GetDay(), Vn.GetMonth(), Vn.GetYear(), Vn.GetHour(), Vn.GetMinute(), Vn.GetSecond());
	DrawText(Clock, FLinearColor::White, 24, 20, Big, 1.0f);
	DrawText(U->bPaused ? TEXT("tạm dừng") : Rate(U->TimeScale), FLinearColor(0.7f, 0.8f, 1.f), 24, 46, Small, 1.0f);
	const FString Meter = Pawn->ExposureOffsetEV() != 0 ? FString::Printf(TEXT(" (lệch %+.0f EV so với đo sáng)"), Pawn->ExposureOffsetEV()) : FString(TEXT(" (đo sáng tự động)"));
	DrawText(FString::Printf(TEXT("phơi sáng EV100 %.1f"), Pawn->ExposureEV100()) + Meter + (U->bGlare ? TEXT("  ·  lóa: như mắt người") : TEXT("  ·  lóa: tắt")),
		FLinearColor(0.7f, 0.8f, 1.f), 24, 66, Small, 1.0f);
	if (U->bSodium)
		DrawText(FString::Printf(TEXT("đuôi natri Sao Thủy (T): mô phỏng vật lý, phóng sáng ×%s như ảnh lọc sóng hẹp 589 nm · mắt thường không thấy"),
			*FString::SanitizeFloat(U->SodiumGain, 0)), FLinearColor(1.f, 0.8f, 0.45f), 24, 86, Small, 1.0f);
	if (U->bEnhancedColour)
		DrawText(TEXT("màu tăng cường (Y): ảnh MESSENGER 3 bước sóng, kéo giãn màu để tách loại đá · mắt thường thấy xám nâu"),
			FLinearColor(0.6f, 0.85f, 1.f), 24, 106, Small, 1.0f);
	const FString PathLine = Pawn->PathStatus();
	if (!PathLine.IsEmpty())
		DrawText(PathLine, PathLine.StartsWith(TEXT("[")) ? FLinearColor(1.f, 0.35f, 0.3f) : FLinearColor(0.6f, 1.f, 0.7f), 24, 90, Small, 1.0f);
	if (Pawn->InGalaxy())
	{
		const bool bM87 = U->ActiveHole == 1, bOther = U->ActiveHole >= 2;
		const double Rg = Pawn->Altitude() / U->HoleRgKm();
		const bool bNearHole = Rg < 3e5 || bOther;
		DrawText(bOther ? U->HoleTitle() : bM87 ? FString(TEXT("M87* · hố đen tâm thiên hà M87 (5,4 tỷ lần Mặt Trời · ảnh EHT đầu tiên, 2019)"))
			: bNearHole ? FString(TEXT("Sgr A* · hố đen tâm Ngân Hà (4,3 triệu lần Mặt Trời)")) : FString(TEXT("Ngân Hà")), FLinearColor(1.f, 0.85f, 0.45f), 24, Canvas->ClipY - 92, Big, 1.3f);
		const FVector SunKm = U->PositionsKm()[U->Catalog().Find("sun")];
		const FString Hole = bNearHole ? FString::Printf(TEXT(" = %.3g GM/c² (chân trời sự kiện ở 2, bóng đen ở 5,2)"), Rg) : FString();
		if (bOther)
			DrawText(FString::Printf(TEXT("cách %s %s%s  ·  cách Mặt Trời %s"), *U->HoleName(), *Distance(Pawn->Altitude()), *Hole,
				*Distance((Pawn->CameraKm() - SunKm).Size())), FLinearColor(0.8f, 0.85f, 0.95f), 24, Canvas->ClipY - 58, Small, 1.0f);
		else if (bM87)
			DrawText(FString::Printf(TEXT("cách M87* %s%s  ·  cách Mặt Trời %s (ánh sáng đi 55 triệu năm: ta thấy M87 của thời ấy)"),
				*Distance(Pawn->Altitude()), *Hole, *Distance((Pawn->CameraKm() - SunKm).Size())),
				FLinearColor(0.8f, 0.85f, 0.95f), 24, Canvas->ClipY - 58, Small, 1.0f);
		else
			DrawText(FString::Printf(TEXT("cách tâm %s%s  ·  cách Mặt Trời %s  ·  Mặt Trời cách tâm %s (mô hình, xem tests/milkyway_research.md)"),
				*Distance(Pawn->Altitude()), *Hole, *Distance((Pawn->CameraKm() - SunKm).Size()), *Distance((U->GalacticCentreKm() - SunKm).Size())),
				FLinearColor(0.8f, 0.85f, 0.95f), 24, Canvas->ClipY - 58, Small, 1.0f);
		if (bNearHole)
		{
			static const TCHAR* ModesM87[] = {
				TEXT("B: dòng khí đang ẩn · chỉ thấy ánh sáng nền bị bẻ cong (sao của thiên hà M87, Ngân Hà ở xa)"),
				TEXT("B: dòng khí nhìn bằng mắt · độ sáng là CẬN TRÊN (coi cả nhân M87, V = 17,4, là của dòng khí) · chưa vẽ tia phản lực"),
				TEXT("B: sóng vô tuyến 1,3 mm (230 GHz) như EHT chụp · màu giả · mắt không thấy · nét tuyệt đối (chưa làm mờ)"),
				TEXT("B: sóng vô tuyến 1,3 mm (230 GHz) · màu giả · làm mờ về độ phân giải EHT (20 µas): vành 42 µas như ảnh 2019")};
			static const TCHAR* Modes[] = {
				TEXT("B: dòng khí đang ẩn · chỉ thấy ánh sáng nền bị bẻ cong (sao S, cụm sao nhân, Ngân Hà)"),
				TEXT("B: dòng khí nhìn bằng mắt · ngoại suy từ hồng ngoại gần, sai số ~×10 · sao S quỹ đạo GRAVITY 2022"),
				TEXT("B: sóng vô tuyến 1,3 mm (230 GHz) như EHT chụp · màu giả · mắt không thấy · nét tuyệt đối (chưa làm mờ)"),
				TEXT("B: sóng vô tuyến 1,3 mm (230 GHz) · màu giả · mắt không thấy · làm mờ về độ phân giải EHT (20 µas)")};
			if (U->CineOn())
				DrawText(FString::Printf(TEXT("V: ĐIỆN ẢNH · giả định hố đen đang ăn %g%% Eddington: đĩa mỏng Novikov–Thorne, mép ngoài %s M · vật lý đúng nhưng KHÔNG phải trạng thái hiện nay (V: đổi mức ăn · về thật)"),
					U->DiscRate() * 100.0, *FText::AsNumber(FMath::RoundToInt64(U->DiscRoutM())).ToString()),
					FLinearColor(0.6f, 0.85f, 1.f), 24, Canvas->ClipY - 140, Small, 1.0f);
			if (U->DiscOn())
				DrawText(U->bDiscStreaks ? TEXT("X: vân xoáy trên đĩa là MINH HỌA nhiễu loạn (MRI) bị chuyển động quay kéo dài, quay đúng tốc độ Kepler · không phải mô phỏng")
					: TEXT("X: đĩa trơn (mô hình Novikov–Thorne, không vân)"), FLinearColor(0.6f, 0.85f, 1.f, 0.8f), 24, Canvas->ClipY - 160, Small, 1.0f);
			const FString ModeText = bOther ? FString(U->FlowMode == 0 ? TEXT("B: đĩa khí đang ẩn · chỉ thấy ánh sáng nền bị bẻ cong") : *U->HoleNote())
				: FString((bM87 ? ModesM87 : Modes)[FMath::Clamp(U->FlowMode, 0, 3)]);
			const FString SpinText = bOther ? FString::Printf(TEXT(" (%s)"), *U->HoleSpinNote()) : FString(bM87 ? TEXT(" (chưa đo chắc chắn)") : TEXT(" (chưa đo được; EHT ưa 0,5 hoặc 0,94)"));
			DrawText(ModeText + FString::Printf(TEXT("   ·   K: độ quay a* = %.3g"), U->Spin()) + SpinText,
				FLinearColor(1.f, 0.75f, 0.5f), 24, Canvas->ClipY - 120, Small, 1.0f);
		}
	}
	else if (Pawn->InCraft() && U->ActiveCraft >= 0 && U->ActiveCraft < U->CraftCount())
	{
		// a spacecraft: name, kind, years, agency; what it did; where it is shown (a representative place, labelled);
		// the model's credit and the size it is drawn at
		const FCraft& C = U->Craft(U->ActiveCraft);
		DrawText(FString::Printf(TEXT("%s  ·  %s"), *C.Name, *C.KindVi), FLinearColor(1.f, 0.85f, 0.45f), 24, Canvas->ClipY - 92, Big, 1.3f);
		DrawText(FString::Printf(TEXT("%s  ·  %s  ·  tàu %d/%d (C / Shift+C)"), *C.Years, *C.Agency, U->ActiveCraft + 1, U->CraftCount()),
			FLinearColor(0.8f, 0.85f, 0.95f), 24, Canvas->ClipY - 58, Small, 1.0f);
		DrawText(C.Summary, FLinearColor(0.9f, 0.92f, 1.f), 24, Canvas->ClipY - 140, Small, 1.0f);
		const FString Span = C.SpanNoteAt(U->JulianDate());
		DrawText(FString::Printf(TEXT("%s  ·  cách camera %s%s%s"), *U->CraftPlaceText(U->ActiveCraft), *Distance(Pawn->Altitude()), Span.IsEmpty() ? TEXT("") : TEXT("  ·  "), *Span),
			FLinearColor(1.f, 0.75f, 0.5f), 24, Canvas->ClipY - 120, Small, 1.0f);
		DrawText(C.CreditAt(U->JulianDate()), FLinearColor(0.7f, 0.75f, 0.85f, 0.8f), 24, Canvas->ClipY - 160, Small, 1.0f);
		if (C.Place == ECraftPlace::Surface)
		{
			// the ground: what is real in it (colour, albedo, light) and what is illustrative (the scanned detail); night
			const bool bNight = U->CraftGroundLux(U->ActiveCraft) <= 0.0;
			FString G = bNight ? TEXT("đang là ban đêm ở đây (Mặt Trời dưới chân trời): tua thời gian bằng , . để thấy ban ngày  ·  ") : TEXT("");
			G += !C.Terrain.IsEmpty() && U->GroundShown()
				? TEXT("địa hình thật đo bằng laser (mỗi điểm 250 m); chi tiết nhỏ hơn là vật liệu quét minh họa (Poly Haven CC0); màu đất ước lượng")
				: U->CraftGround(U->ActiveCraft) && U->GroundShown()
				? TEXT("mặt đất cận cảnh: chi tiết là vật liệu quét minh họa (Poly Haven CC0), màu và độ phản xạ theo bản đồ thật")
				: C.SurfaceRadiusKm > 0 ? TEXT("đứng trên hình dạng thật của thiên thể (mô hình từ ảnh của tàu mẹ)")
				: U->EarthTilesShown() ? TEXT("mặt đất: ảnh 3D thật của Google qua Cesium ion, cảnh quan ngày nay (tháp và bệ của SpaceX; Saturn V từng đứng trên bệ phóng di động)")
				: TEXT("");
			if (!G.IsEmpty()) DrawText(G, FLinearColor(0.75f, 0.8f, 0.9f, 0.8f), 24, Canvas->ClipY - 180, Small, 1.0f);
		}
		else if (C.Place != ECraftPlace::Surface && U->SunVisibleFrom(U->CraftKmOf(U->ActiveCraft), INDEX_NONE) < 0.01)
		{
			// in a planet's shadow (the ISS spends ~36 of its 92 minutes there): unlit, not a fault
			DrawText(TEXT("tàu đang trong bóng của hành tinh, không có ánh Mặt Trời: tua thời gian bằng , . để thấy tàu được chiếu sáng"),
				FLinearColor(0.75f, 0.8f, 0.9f, 0.8f), 24, Canvas->ClipY - 180, Small, 1.0f);
		}
	}
	else if (L.IsValidIndex(Focus))
	{
		DrawText(L[Focus].NameVi, FLinearColor(1.f, 0.85f, 0.45f), 24, Canvas->ClipY - 92, Big, 1.3f);
		const FString Where = L[Focus].Kind == EBodyKind::Star ? FString::Printf(TEXT("độ cao %s"), *Distance(Pawn->Altitude()))
			: FString::Printf(TEXT("độ cao %s  ·  cách Mặt Trời %s"), *Distance(Pawn->Altitude()), *Distance(U->PositionsKm()[Focus].Size()));
		const double Lux = U->SunlightLux(Focus);
		const FString Light = Lux > 0 ? FString::Printf(TEXT("  ·  nắng %s lux (%.3g%% so với Trái Đất)"),
			*FText::AsNumber(FMath::RoundToInt64(Lux)).ToString(), Lux / U->SolarLux1AU * 100.0) : FString();
		DrawText(Where + Light,
			FLinearColor(0.8f, 0.85f, 0.95f), 24, Canvas->ClipY - 58, Small, 1.0f);
	}
	if (bShowHelp)
	{
		const TCHAR* Help[2] = {
			TEXT("Kéo chuột: xoay  ·  Lăn: zoom  ·  Nhấp đúp: bay tới  ·  0–9: Mặt Trời…Diêm Vương  ·  M: Mặt Trăng  ·  Tab: vệ tinh  ·  H: Ngân Hà  ·  J: hố đen tiếp theo  ·  B: hố đen  ·  V: cho hố đen ăn  ·  X: vân đĩa  ·  K: độ quay  ·  C: tàu vũ trụ"),
			TEXT(", . : tốc độ thời gian  ·  Space: dừng  ·  N: hiện tại  ·  O: quỹ đạo  ·  G: lóa  ·  [ ]: phơi sáng  ·  Backspace: đo sáng tự động  ·  P: thêm khung quay  ·  Delete: xóa khung  ·  R: ghi đường bay  ·  L: phát lại  ·  F1: ẩn chữ")};
		for (int32 I = 0; I < 2; ++I)
		{
			float W, H;
			GetTextSize(Help[I], W, H, Small, 1.0f);
			DrawText(Help[I], FLinearColor(1, 1, 1, 0.55f), Canvas->ClipX - W - 24, Canvas->ClipY - (I == 0 ? 36 : 18), Small, 1.0f);
		}
	}
}
