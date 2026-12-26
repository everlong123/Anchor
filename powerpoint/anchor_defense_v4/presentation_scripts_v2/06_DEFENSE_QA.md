# DEFENSE QA — 42 câu hỏi phản biện và câu trả lời trực tiếp

Các câu trả lời dùng ngôi “em”. Mỗi câu nên trả lời kết luận trước, sau đó mới mở rộng khi Hội đồng hỏi tiếp.

## A. Bài toán và kiến trúc

### 1. “Đề tài của em giải quyết vấn đề gì?”

“Anchor giải quyết đường đi từ dữ liệu giá nhiều nguồn đến phân tích, forecast và truy vấn có bằng chứng. Đóng góp không chỉ là một model mà là pipeline dữ liệu, versioning, scoring và Agent cùng hoạt động trong một hệ thống.”

### 2. “Thời gian thực ở đây có chính xác là real-time không?”

“Trong phạm vi đề tài, dữ liệu cập nhật theo lô cuối phiên và chưa phải tick-level streaming. Real-time được dùng cho lớp API/Agent: sau khi batch sẵn sàng, người dùng truy vấn tương tác ngay.”

### 3. “Nếu cần tick-level thì phải thay đổi gì?”

“Cần streaming ingestion, stateful windows, cơ chế cập nhật Gold theo sự kiện, policy cho forming bars và cách scoring theo thời điểm nhận. Đó là phạm vi mới, chưa phải capability hiện tại.”

### 4. “React có trực tiếp gọi Agent hoặc model không?”

“Không. React gửi request đến backend. Agent, tool registry, service và evidence nằm ở backend; model được Predictor nạp từ registry.”

### 5. “Nếu bỏ Gemini thì hệ thống còn Agent không?”

“Còn. Local routing, tool registry, Pydantic validation, gọi service và evidence verification vẫn hoạt động. Gemini là planner/generator tùy chọn, không phải toàn bộ Agent.”

### 6. “Vì sao dùng cả Parquet và MySQL?”

“Parquet phù hợp OHLCV và Gold phân vùng theo mã/thời gian. MySQL phù hợp prediction ledger, metadata và trạng thái cần phục vụ API. Em không lưu toàn bộ lịch sử giá vào MySQL.”

### 7. “Đóng góp của em khác gì việc ghép các thư viện?”

“Em không nhận mình xây Pandas, PyTorch, FastAPI hay Airflow. Phần em xây là cách tổ chức Bronze–Silver–Gold, contracts, quality gate, DAG, trainer/registry/predictor, ledger, tool và evidence layer để các thư viện trở thành một hệ thống có thể kiểm chứng.”

## B. Data Lakehouse và chất lượng

### 8. “Vì sao cần Bronze, Silver và Gold?”

“Ba lớp tách trách nhiệm. Bronze giữ căn cứ nguồn; Silver chuẩn hóa, kiểm tra và canonicalize; Gold tạo feature, target và dữ liệu phục vụ consumer. Khi có lỗi, mình biết lỗi nằm ở nguồn, làm sạch hay feature engineering.”

### 9. “Silver kiểm tra OHLC cụ thể thế nào?”

“High phải lớn hơn hoặc bằng open và close; low phải nhỏ hơn hoặc bằng open và close; high phải lớn hơn hoặc bằng low; giá phải dương. Volume không được âm hoặc vô hạn; timestamp bắt buộc có và được chuẩn hóa UTC.”

### 10. “Cho một ví dụ bản ghi bị loại.”

“Open bằng 100, high bằng 98, low bằng 95, close bằng 97 là invalid OHLC vì high thấp hơn open. Nếu volume bằng -1 thì có thêm invalid volume. Dòng được ghi lý do và quarantine, không silent drop.”

### 11. “Bản ghi lỗi có bị mất không?”

“Không mất không dấu vết. `silver.py` tạo error frame, thêm `error_reason`, ghi parquet vào vùng `_errors`, log số dòng và đưa các counter vào quality report. Chỉ phần usable được dùng tiếp.”

### 12. “Silver có xử lý duplicate không?”

“Có. Sau khi validate, hệ thống deduplicate theo symbol–timestamp, xử lý same-bar và canonicalize daily sessions. Các số lượng duplicate/session aggregation được ghi vào quality report.”

### 13. “961/966 có nghĩa 99,5% dữ liệu chính xác không?”

“Không. Đây là 961 mã đủ điều kiện công bố trên 966 mã được xử lý trong một replay. Nó đo coverage của publication gate, không đo accuracy của giá hay mô hình.”

### 14. “966/966 có nghĩa mọi mã đều sạch không?”

“Không. 966/966 nói các mã đã đi qua xử lý Gold. Một số dòng có thể bị quarantine và một số mã có thể không vượt publication gate, nên mới có 961/966.”

### 15. “Quality gate khác Silver thế nào?”

“Silver kiểm tra ở mức bản ghi và lớp dữ liệu. Quality gate kiểm tra batch ở mức tổng thể như integrity, freshness, source agreement, provider agreement và offender completeness trước khi commit snapshot.”

### 16. “Nếu một nguồn ingest lỗi thì có công bố không?”

“Không thể mặc định công bố toàn bộ. DAG ghi trạng thái task, quality gate thu thập evidence và publication policy quyết định partial, warning hoặc failed. Hệ thống không được suy ra pass từ check thiếu.”

### 17. “Lakehouse có time travel không?”

“Chưa đầy đủ như Iceberg. Hệ thống có Parquet partition, manifest, lineage và data_version để truy vết input đã dùng, nhưng partition bị ghi đè thì lineage không tự khôi phục giá cũ. Muốn tái lập cần giữ snapshot, code và cấu hình.”

### 18. “Vì sao không dùng Iceberg?”

“Prototype hiện tại chấp nhận giảm thành phần vận hành và dùng Parquet cùng catalog/manifest. Đổi lại, hệ thống thiếu time travel và schema evolution đầy đủ. Nếu yêu cầu reproducibility ở mức enterprise tăng lên, Iceberg là hướng mở rộng hợp lý.”

## C. Airflow và vận hành

### 19. “Vì sao ingest chạy song song nhưng Silver chạy sau?”

“Các nguồn độc lập có thể ingest song song để giảm thời gian. Silver là điểm hợp nhất cần đủ input và một quy tắc chuẩn hóa chung, nên nó chờ các upstream cần thiết.”

### 20. “Nếu task lỗi thì retry có giải quyết mọi vấn đề không?”

“Không. Retry xử lý lỗi tạm thời như provider hoặc container transient. Nó không biến bản ghi invalid hoặc quality report thiếu thành dữ liệu hợp lệ. Quality gate vẫn phải pass theo evidence.”

### 21. “Airflow có thể chạy chồng hai batch không?”

“DAG hiện giới hạn `max_active_runs=1`, nên tránh hai run cùng điều khiển snapshot. Consumer phía sau chỉ chạy sau commit của snapshot tương ứng.”

### 22. “Tại sao cần freeze và commit snapshot?”

“Freeze chốt các input/candidate của batch; quality gate kiểm tra; commit mới cập nhật head/catalog. Nhờ vậy consumer không đọc một tập dữ liệu đang thay đổi giữa chừng.”

## D. Forecasting và leakage

### 23. “Training và inference được tách thế nào?”

“Trainer dùng Gold lịch sử để đánh giá và lưu artifact vào registry. Predictor nạp artifact cùng Gold đã duyệt để tạo forecast và ghi ledger. Request đọc forecast không tự chạy training.”

### 24. “Leakage được ngăn bằng cơ chế nào?”

“Chia theo thứ tự thời gian, scaler chỉ fit trên train, input tại T không dùng tương lai, và train fold yêu cầu `label_end < start` của fold. Walk-forward còn tách signal date khỏi execution date.”

### 25. “Giải thích ví dụ session 98, label 103 và cutoff 100.”

“Mẫu có input kết thúc ở 98 nhưng nhãn T+5 cần giá đến 103. Vì 103 nằm sau cutoff 100, mẫu đó không được train. Chỉ input trước cutoff là chưa đủ; toàn bộ nhãn cũng phải nằm trước mốc.”

### 26. “`label_end` trong code có ý nghĩa gì?”

“Nó là phiên cuối cần quan sát để hoàn tất nhãn của mẫu, trong implementation Global LSTM lấy theo horizon dài nhất. `evaluate()` dùng nó để chọn prior trước fold test, tránh nhãn tương lai lọt vào train.”

### 27. “Tại sao chọn LSTM?”

“LSTM phù hợp để thử nghiệm chuỗi có phụ thuộc theo thời gian, nhưng em không coi nó là mặc định tốt nhất. Vì vậy em đặt cạnh persistence, linear, ARIMA, regional và global để đo trên cùng phạm vi.”

### 28. “Vì sao phải có baseline giữ nguyên giá?”

“Baseline cho biết mô hình phức tạp có vượt hành vi đơn giản hay không. Nếu không vượt, độ phức tạp chưa chứng minh được giá trị trong phạm vi đo.”

### 29. “Global LSTM có input cụ thể là gì?”

“Mỗi mẫu có 20 phiên; mỗi phiên có 19 feature và 19 availability mask, tổng 38 giá trị. LSTM có 32 hidden units và tạo output trực tiếp cho T+1, T+5, T+10 và T+20.”

### 30. “Vì sao cần mask nếu đã fill missing bằng 0?”

“Vì zero thật và zero placeholder khác nhau. Mask bằng 1 cho zero thật và bằng 0 cho feature thiếu được fill zero, giúp model nhận biết trạng thái quan sát.”

### 31. “Global LSTM có chỉ dự báo giá không?”

“Không chỉ có mean return. Forward còn tạo logits hướng, volatility, quantiles và adverse/favorable excursion; loss kết hợp các mục tiêu đó. Slide chính tập trung bốn direct horizons để dễ đọc.”

### 32. “Vì sao Global LSTM không tốt nhất?”

“Benchmark cho thấy Global LSTM là 1,192 ở T+1 và 2,590 ở T+5, trong khi local LSTM là 1,176 và 2,449. Em không chọn một nguyên nhân duy nhất vì chưa có ablation; phân phối mã, scale, số cửa sổ và cấu hình đều cần kiểm tra riêng.”

### 33. “Bốn mã có đủ để kết luận không?”

“Không. Đây là FPT, VCB, AAPL và MSFT qua hai fold, mỗi model có 202 forecast cho từng horizon. Kết luận chỉ có phạm vi mẫu này, không phải toàn thị trường.”

### 34. “1,176 tốt hơn 1,181 có đáng kể không?”

“Chênh khoảng 0,005 điểm phần trăm ở T+1, rất nhỏ. Em chưa có kiểm định ý nghĩa thống kê nên không gọi là cải thiện vượt trội.”

### 35. “MAE thấp có nghĩa có lợi nhuận không?”

“Không. MAE đo sai số return; lợi nhuận còn phụ thuộc signal, execution, phí, slippage và position rule. Backtest là phép đo riêng.”

## E. Publication, settlement và Agent

### 36. “Publication khác settlement thế nào?”

“Publication là lúc forecast được tạo và lưu. Settlement là lúc target session đã có actual close hợp lệ để tính error/direction. AAPL #57151 đã published nhưng `actual_close` còn null.”

### 37. “Vì sao `rank_verified_lstm()` trả về rỗng?”

“`quality()` chỉ dùng forecast có actual close, giá và reference hợp lệ, rồi yêu cầu các mã có cùng tập target dates. Khi chưa đủ chuỗi ngày đồng nhất, rows rỗng là behavior đúng, không phải ranking thất bại.”

### 38. “Tại sao không lấy benchmark để trả lời ranking?”

“Benchmark là kết quả hồi cứu được aggregate theo model/horizon trên bốn mã. Ranking tool trả lời dữ liệu ledger đã settlement gần đây. Hai tập có thời điểm và điều kiện khác nhau nên không được trộn.”

### 39. “Agent hạn chế hallucination thế nào?”

“Câu hỏi số liệu đi qua tool/service; Pydantic kiểm tra tham số; evidence kiểm tra symbol, session, finite values, horizon, reference và conflict; response chỉ dùng evidence đã chọn. Khi thiếu evidence, Agent qualify hoặc decline.”

### 40. “Gemini làm gì và không làm gì?”

“Gemini có thể hỗ trợ planner hoặc generator tùy cấu hình. Gemini không phải nguồn giá và không được dùng để tự điền số. Tool/service backend cung cấp số liệu; evidence kiểm tra trước khi phản hồi.”

### 41. “149/150 có phải Agent accuracy 99,3% không?”

“Không. Đó là routing đúng trên một holdout local khi tắt LLM. Evidence, expected number và unavailable có mẫu số riêng; con số này không đại diện Gemini live hoặc mọi câu hỏi.”

### 42. “Nếu tool trả rows rỗng thì Agent làm gì?”

“Agent đọc note/count và nói chưa đủ dữ liệu theo điều kiện. Với ranking, Agent không tạo danh sách giả, không dùng forecast chưa settlement và không biến rỗng thành một kết luận mạnh hơn evidence.”

## F. Đóng góp và giới hạn

### 43. “Đóng góp chính của khóa luận là gì?”

“Là tích hợp một đường đi có thể kiểm chứng: dữ liệu được chuẩn hóa và quality gate trước khi dùng; model và Gold input được version hóa khi tạo forecast; Agent gọi tool và kiểm tra evidence trước khi trả lời.”

### 44. “Giới hạn lớn nhất là gì?”

“Batch cuối phiên thay vì tick-level; Parquet lineage chưa full time travel; benchmark forecast mới bốn mã qua hai fold; Agent holdout tắt LLM; và kết quả MAE chưa cho phép kết luận lợi nhuận.”

### 45. “Nếu có thêm thời gian, em ưu tiên gì?”

“Em ưu tiên mở rộng benchmark theo nhiều giai đoạn và nhiều nhóm mã, bổ sung kiểm định thống kê; bắt buộc model_version cùng data_version trong ledger; đánh giá Gemini live và quantile calibration trên các phiên đã settlement. Streaming chỉ nên làm sau khi yêu cầu nghiệp vụ thực sự cần tick-level.”

### 46. “Hệ thống có thể dùng để mua bán ngay không?”

“Em không trình bày hệ thống như công cụ cam kết mua bán hoặc lợi nhuận. Forecast, scoring và backtest chỉ có ý nghĩa trong phạm vi dữ liệu, model, execution và giả định đã nêu.”

### 47. “Nếu phải tóm tắt chất lượng trong một câu?”

“Anchor đã tạo được đường đi có thể lần theo từ dữ liệu giá, qua quality và Gold version, đến forecast và câu trả lời của Agent; đồng thời ghi rõ nơi nào chưa đủ bằng chứng thay vì che giấu bằng một con số.”

## G. Câu trả lời khi bị hỏi ngoài phạm vi

### 48. “Em có chứng minh model này tốt nhất toàn thị trường không?”

“Không. Audit chỉ chứng minh kết quả trong cohort và hai fold đã nêu. Em không muốn suy rộng vượt quá thiết kế thực nghiệm.”

### 49. “Em có chứng minh dữ liệu không còn lỗi không?”

“Không. Em chứng minh pipeline có rule, quarantine, quality report và publication gate; 961/966 là kết quả coverage trong replay, không phải khẳng định dữ liệu hoàn hảo.”

### 50. “Em có đo accuracy của Gemini không?”

“Chưa trong holdout được báo cáo. Holdout hiện tại tắt LLM để test logic deterministic. Gemini live cần benchmark riêng cố định provider, model, prompt, network và rubric.”

### 51. “Nếu chưa biết câu trả lời chi tiết thì em xử lý thế nào?”

“Em sẽ nói rõ phần nào code/audit xác nhận được, phần nào chưa đo, và không suy đoán thay cho bằng chứng. Nếu cần kết luận mới, em sẽ nêu thí nghiệm hoặc dữ liệu cần bổ sung.”

---

## Biên bản review sáu vai trò

Bộ V2 đã được tự kiểm tra theo sáu góc nhìn độc lập:

1. **Giảng viên Data Engineering:** kiểm tra Bronze/Silver/Gold, OHLCV rule, quarantine, duplicate, manifest, data_version, Airflow dependency và publication gate. Kết quả: đã phân biệt rõ row-level validation với batch-level publication; đã nêu giới hạn chưa có full time travel.
2. **Giảng viên Machine Learning:** kiểm tra cutoff, `label_end`, ví dụ session 98 → 103 với train cutoff 100, sáu phương pháp, baseline, 20 × 38 input, masks, multi-horizon, MAE và phạm vi bốn mã. Kết quả: không gọi Global LSTM là tốt nhất mặc định, không suy MAE thành lợi nhuận.
3. **Giảng viên Software Architecture:** kiểm tra ba đường đi dữ liệu/model/Agent, training–serving separation, MySQL–Parquet responsibilities, snapshot và retry/failure behavior. Kết quả: đã nói rõ consumer chạy sau commit và retry không biến quality failure thành pass.
4. **Giảng viên AI/LLM:** kiểm tra local routing, optional Gemini, tool schema, evidence validation, null handling và holdout khi tắt LLM. Kết quả: đã tách deterministic backend behavior khỏi Gemini live quality, không tuyên bố hallucination bằng không.
5. **Huấn luyện viên thuyết trình học thuật:** kiểm tra mỗi slide có một thông điệp, mở bằng kết luận, dùng callback và chốt bằng giới hạn. Kết quả: bản Defense giữ mạch 15 phút; bản Master có phần căn cứ kỹ thuật tách khỏi lời nói.
6. **Người nghe chưa biết Anchor:** kiểm tra thuật ngữ và khả năng theo dõi từ dữ liệu đến UI. Kết quả: đã giải thích realtime, baseline, publication/settlement, verified ranking và lý do các mẫu số không được cộng thành một accuracy.

**Kết luận review:** bộ V2 ưu tiên tính kiểm chứng và sự trung thực về phạm vi. Các điểm còn chưa thể khẳng định được giữ dưới dạng giới hạn hoặc hướng thí nghiệm, không biến thành claim trong lời nói.
