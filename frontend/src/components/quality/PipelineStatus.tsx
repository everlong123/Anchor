import { useI18n } from "@/lib/i18n";
import { Details } from "@/components/common/Details";

// Kiểu Run mô tả dữ liệu có các trường như run_id, observed_at, scheduler. TypeScript dùng mô tả này
// để kiểm tra cách truyền và đọc dữ liệu.
type Run = {
  run_id?: string; observed_at?: string; scheduler?: string; state?: string; enabled?: boolean;
  started?: string; finished?: string; next_run?: string; tasks?: Record<string, string>;
};

// React dùng phần JSX trả về để dựng giao diện của PipelineStatus. Phần tử ngoài cùng ở nhánh này là
// <section>.
export function PipelineStatus({ value }: { value: unknown }) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const run = (value ?? {}) as Run;
  const labels: Record<string, string> = {
    healthy: "Hoạt động", unhealthy: "Chậm phản hồi", failed: "Thất bại", success: "Thành công",
    upstream_failed: "Bị chặn do bước trước lỗi", running: "Đang chạy", pending: "Đang chờ",
    queued: "Đã xếp hàng", up_for_retry: "Chờ thử lại", skipped: "Bỏ qua", scheduled: "Đã lên lịch",
    unknown: "Chưa có dữ liệu",
  };
  // React dùng phần JSX trả về để dựng giao diện của status. Phần tử ngoài cùng ở nhánh này là <span>.
  function status(code = "unknown") {
    const tone = ["success", "healthy"].includes(code) ? "text-primary"
      : ["failed", "upstream_failed", "unhealthy"].includes(code) ? "text-negative" : "text-muted";
    return <span className={tone}>{vi ? labels[code] ?? code : code.replaceAll("_", " ")}</span>;
  }
  // Định dạng thời gian của lần xử lý để hiển thị trong bảng trạng thái.
  const time = (date?: string) => date ? new Date(date).toLocaleString(vi ? "vi-VN" : "en-GB",
    { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }) : "—";
  const afterCommit = vi ? "Sau khi công bố giá" : "After price publication";
  const steps = [
    ["silver", vi ? "Chuẩn hóa dữ liệu" : "Clean data", vi ? "Sau khi nạp dữ liệu các thị trường" : "After market ingestion"],
    ["gold", vi ? "Tổng hợp giá và chỉ báo" : "Build prices and indicators", vi ? "Sau khi đối soát và chốt đầu vào" : "After reconciliation and input freeze"],
    ["quality_gate", vi ? "Kiểm tra chất lượng" : "Data audit", vi ? "Sau khi tạo dữ liệu Gold" : "After the Gold build"],
    ["commit_snapshot", vi ? "Công bố giá trên web" : "Publish prices", vi ? "Sau khi kiểm tra chất lượng" : "After the data audit"],
    ["settle", vi ? "Đối chiếu dự báo với giá thực tế" : "Score predictions against actuals", afterCommit],
    ["universe_forecast", vi ? "Dự báo từng mã" : "Per-symbol forecasts", afterCommit],
    ["global_forecast", vi ? "Dự báo bằng mô hình chung" : "Global model forecasts", afterCommit],
    ["serving", vi ? "Chuẩn bị dữ liệu phục vụ truy vấn" : "Prepare data for queries", afterCommit],
    ["walk_forward", vi ? "Kiểm định cuốn chiếu" : "Walk-forward tests", afterCommit],
  ];
  return <section className="rounded-lg border border-hairline bg-surface p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="section-title">Airflow · {vi ? "Điều phối xử lý dữ liệu" : "Pipeline orchestration"}</h2>
      <span className="text-small">{vi ? "Bộ lập lịch" : "Scheduler"} · {status(run.scheduler)}</span>
    </div>
    {run.scheduler && run.scheduler !== "unknown" ? <>
      <div className="my-4 flex flex-wrap gap-x-8 gap-y-2 text-small">
        <span>{vi ? "Lượt gần nhất" : "Latest run"} · {time(run.started)} · {status(run.state)}</span>
        {run.finished && <span>{vi ? "Kết thúc" : "Finished"} · {time(run.finished)}</span>}
        <span>{vi ? "Lịch tiếp theo" : "Next scheduled run"} · {!run.enabled ? (vi ? "Tạm dừng" : "Paused")
          : run.next_run ? time(run.next_run) + " (UTC+7)" : (vi ? "Chưa có lịch mới" : "Not yet scheduled")}</span>
      </div>
      {run.tasks?.commit_snapshot === "success" && <p className="mb-3 text-small text-primary">
        {vi ? "Giá của các mã đạt kiểm tra đã được công bố trên web." : "Prices for approved symbols are live."}
      </p>}
      <Details title={vi ? "Tác vụ và điều kiện chạy" : "Tasks and conditions"}>
      {run.run_id && <p className="mb-3 break-all font-mono text-small text-muted">{run.run_id}</p>}
      <p className="mb-3 text-small text-muted">{vi
        ? "Sau khi kiểm tra chất lượng, hệ thống công bố giá của các mã đạt yêu cầu. Dự báo và kiểm định chạy sau đó."
        : "After the audit, approved prices are published. Forecasts and backtests run afterwards."}</p>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map(([id, title, note]) => <li key={id} className="rounded-md border border-hairline p-3 text-small">
          <div className="mb-2 text-muted">{id}</div>
          <div className="mb-1 font-semibold text-ink">{title}</div>
          <p className="mb-2 text-muted">{note}</p>
          {status(run.tasks?.[id])}
        </li>)}
      </ol>
      </Details>
      {run.scheduler === "unhealthy" && <p className="mt-3 text-small text-muted">{vi
        ? "Chưa nhận được tín hiệu mới từ bộ lập lịch. Khi chạy tuần tự, tác vụ dài có thể làm tín hiệu đến chậm."
        : "Scheduler heartbeat delayed. A long sequential task can delay updates."}</p>}
    </> : <p className="mt-2 text-small text-muted">{vi
      ? "Chưa nhận được trạng thái mới từ Airflow. Hãy kiểm tra dịch vụ airflow-status."
      : "No recent Airflow status. Check airflow-status."}</p>}
  </section>;
}
