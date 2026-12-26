import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { usePublishedForecasts } from "@/hooks/useForecast";
import { forecastStatus } from "@/lib/priceBasis";
import { errorMessage } from "@/api/client";
import { ErrorState } from "@/components/common/ErrorState";
import { Loading } from "@/components/common/Loading";
import { PriceBasisNotice } from "@/components/common/PriceBasisNotice";
import { fetchLatest } from "@/api/stocks";
import { PageHeader } from "@/components/common/PageHeader";
import { PublishedForecastComparison } from "@/components/forecasting/PublishedForecastComparison";
import { ForecastPathReplay } from "@/components/forecasting/ForecastPathReplay";
import { ForecastVerification } from "@/components/forecasting/ForecastVerification";
import { useMarket } from "@/hooks/useMarket";
import { useI18n, t } from "@/lib/i18n";
import { currencyForSymbol } from "@/utils/format";
import { GlobalForecasts } from "./GlobalForecasts";

// Trang dự báo theo mã đang chọn. Các thành phần bên dưới hiển thị kết quả đã công bố và công cụ thử
// mô hình.
export function ForecastingPage() {
  const { symbol } = useMarket();
  const { locale } = useI18n();
  const currency = currencyForSymbol(symbol);
  // useState trả về một cặp. showGlobal là giá trị của lần hiển thị hiện tại, setShowGlobal yêu cầu
  // React cập nhật giá trị và vẽ lại giao diện.
  const [showGlobal, setShowGlobal] = useState(false);
  // useQuery quản lý việc tải dữ liệu. queryKey nhận diện kết quả trong bộ nhớ đệm, queryFn là hàm
  // được gọi để lấy dữ liệu.
  const current = useQuery({
    queryKey: ["latest", symbol],
    queryFn: () => fetchLatest(symbol),
    staleTime: 60_000,
    retry: 1,
  });
  const publishedQuery = usePublishedForecasts(symbol);
  const status = forecastStatus(current.data, publishedQuery.data);
  const archived = status === "archived";

  return (
    <div className="space-y-6">
      <PageHeader
        section={t("nav.models", locale)}
        title={t("nav.forecast", locale)}
        subtitle={locale === "vi" ? "Anchor lưu dự báo trước giờ mở cửa rồi so sánh với giá đóng cửa thực tế." : "Anchor saves forecasts before the market opens and checks them against the actual close."}
        aside={
          <span className="symbol-chip">
            {symbol}
          </span>
        }
      />

      <PriceBasisNotice symbol={symbol} quote={current.data} forecasts={archived ? undefined : publishedQuery.data?.forecasts} unavailable={current.isError} />
      <section className="panel p-4 sm:p-5">
        <div className="section-head">
          <div>
            <h2 className="section-title">{archived
              ? (locale === "vi" ? "Dự báo đã lưu" : "Archived forecast")
              : status === "current" ? (locale === "vi" ? "Dự báo cho phiên kế tiếp · T+1" : "Next-session forecast · T+1")
              : (locale === "vi" ? "Dự báo đã công bố" : "Published forecasts")}</h2>
          </div>
        </div>
        <div className="pt-4">
          {publishedQuery.isLoading ? (
            <Loading variant="skeleton" className="h-32" />
          ) : publishedQuery.isError ? (
            <ErrorState
              message={errorMessage(publishedQuery.error, t("forecast.published_empty", locale))}
              onRetry={() => void publishedQuery.refetch()}
            />
          ) : (
            <PublishedForecastComparison
              symbol={symbol}
              currency={currency}
              reasonCode={publishedQuery.data?.reason_code}
              targetSession={publishedQuery.data?.target_session ?? null}
              targetClosed={archived}
              forecasts={publishedQuery.data?.forecasts ?? []}
              trainedModels={publishedQuery.data?.trained_models ?? []}
            />
          )}
        </div>
      </section>

      <section id="forecast-verification" className="panel p-4 sm:p-5">
        <div className="section-head">
          <div>
            <h2 className="section-title">{locale === "vi" ? "Dự báo sát giá thực tế đến đâu?" : "How close were the forecasts?"}</h2>
          </div>
        </div>
        <div className="pt-4">
          <ForecastVerification symbol={symbol} currency={currency} />
        </div>
      </section>

      <ForecastPathReplay key={symbol} symbol={symbol} />

      <section className="border-t border-hairline pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="section-kicker">{locale === "vi" ? "Kiểm chứng mở rộng" : "Extended verification"}</p>
            <h2 className="section-title mt-1">{locale === "vi" ? "Global LSTM trên nhiều thị trường" : "Global LSTM across markets"}</h2>
            <p className="section-sub">{locale === "vi" ? "Thử nghiệm riêng, không trộn với dự báo đã công bố cho mã đang chọn." : "A separate experiment, not part of the published forecast for the selected symbol."}</p>
          </div>
          <Link to="/verification" className="inline-flex items-center text-small font-semibold text-primary underline underline-offset-4">
            {locale === "vi" ? "Mở kiểm chứng" : "Open verification"}
          </Link>
        </div>
        <details className="mt-3" onToggle={event => setShowGlobal(event.currentTarget.open)}>
          <summary className="cursor-pointer text-body font-semibold text-ink hover:text-primary">
            {locale === "vi" ? "Mở bảng thử nghiệm" : "Open experiment table"}
          </summary>
          {showGlobal && <div className="mt-4"><GlobalForecasts key={symbol} symbol={symbol} /></div>}
        </details>
      </section>
    </div>
  );
}
