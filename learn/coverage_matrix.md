# Anchor — Knowledge Coverage Matrix

> **MODE 1 — Complete Coverage Audit**  
> Audit source: repository hiện tại tại `D:/School/kltn/stock-lakehouse-ai`, ngày 2026-12-25.  
> Quy ước trạng thái code theo [`learn/tutor_spec.md`](tutor_spec.md): `[ACTIVE_PATH]`, `[DEFINED_ONLY]`, `[EXP_OR_TEST]`, `[NOT_IN_CODE]`, `[UNVERIFIED]`.

## 1. Phạm vi và cách đọc

- `[ACTIVE_PATH]` chỉ dùng khi có bằng chứng nối vào entrypoint runtime: FastAPI router/lifespan, Airflow DAG/`run_scheduled_job.py`, hoặc caller production rõ ràng.
- `[DEFINED_ONLY]` nghĩa là symbol tồn tại nhưng audit chưa thấy được nối vào luồng production chính.
- `[EXP_OR_TEST]` nghĩa là chỉ thấy trong test, benchmark, audit script, smoke script hoặc đường thử nghiệm.
- `[NOT_IN_CODE]` là khái niệm/kỹ thuật thuộc phạm vi cần học nhưng không có implementation Anchor tương ứng; không đồng nghĩa “không cần học”.
- `Learning Status` được đặt `Not started` cho toàn bộ mục: chưa có hồ sơ chứng minh người học đã được dạy, tính tay, thực hành và vượt bài kiểm tra tích lũy.
- Các line reference là bằng chứng định vị, không phải tuyên bố mọi dòng đều được gọi trực tiếp.

## 2. Runtime map đã xác nhận

| Runtime | Bằng chứng | Ý nghĩa |
|---|---|---|
| API | [`backend/app/main.py:92`](../backend/app/main.py#L92)–[`backend/app/main.py:210`](../backend/app/main.py#L210), [`backend/app/api/v1/endpoints/forecasting.py:28`](../backend/app/api/v1/endpoints/forecasting.py#L28) | FastAPI khởi động background services và gắn forecasting router. |
| Daily batch | [`orchestration/dags/lakehouse_daily.py:106`](../orchestration/dags/lakehouse_daily.py#L106)–[`orchestration/dags/lakehouse_daily.py:138`](../orchestration/dags/lakehouse_daily.py#L138) | Airflow gọi các stage, `universe-forecast`, `global-forecast`, `settle`, `serving`, `walk-forward`. |
| Batch worker | [`backend/scripts/run_scheduled_job.py:43`](../backend/scripts/run_scheduled_job.py#L43)–[`backend/scripts/run_scheduled_job.py:219`](../backend/scripts/run_scheduled_job.py#L219) | Nối lệnh scheduled với refresh, forecast, retrain, settlement. |
| Lakehouse | [`backend/app/lakehouse/gold.py:26`](../backend/app/lakehouse/gold.py#L26)–[`backend/app/lakehouse/gold.py:69`](../backend/app/lakehouse/gold.py#L69), [`backend/app/services/batch_flow.py:26`](../backend/app/services/batch_flow.py#L26)–[`backend/app/services/batch_flow.py:35`](../backend/app/services/batch_flow.py#L35) | Bronze → Silver → Gold → quality gate → committed snapshot. |
| Forecast serving | [`backend/app/forecasting/trainer.py:127`](../backend/app/forecasting/trainer.py#L127)–[`backend/app/forecasting/trainer.py#L253`](../backend/app/forecasting/trainer.py#L253), [`backend/app/forecasting/predictor.py:129`](../backend/app/forecasting/predictor.py#L129)–[`backend/app/forecasting/predictor.py#L224`](../backend/app/forecasting/predictor.py#L224) | Train/evaluate/save registry và dựng lịch sử hold-out + forecast tương lai. |

## 3. Knowledge Coverage Matrix

### A — Toán và tính toán nền tảng

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| A | Scalar, vector, matrix | FOUNDATION | `[ACTIVE_PATH]` NumPy/Pandas arrays trong [`forecasting/evaluator.py:10`](../backend/app/forecasting/evaluator.py#L10) và model APIs; không có bài toán minh họa riêng | Số thực, chỉ số mảng | Not started |
| A | Tensor và sequence tensor layout | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` PyTorch tensor trong [`forecasting/dataset.py:21`](../backend/app/forecasting/dataset.py#L21) và `[B,T,F]` implied by [`forecasting/lstm_network.py:23`](../backend/app/forecasting/lstm_network.py#L23) | Vector, matrix, axis | Not started |
| A | Batch/sequence/feature shape | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `batch_first=True`, `output[:, -1, :]` tại [`lstm_network.py:25`](../backend/app/forecasting/lstm_network.py#L25)–[`lstm_network.py:43`](../backend/app/forecasting/lstm_network.py#L43); global model dùng cửa sổ 20 tại [`global_lstm.py:122`](../backend/app/forecasting/global_lstm.py#L122)–[`global_lstm.py:126`](../backend/app/forecasting/global_lstm.py#L126) | Tensor, slicing | Not started |
| A | Broadcasting, reshape, concatenate | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` NumPy/PyTorch `reshape`, `concatenate`, `stack` trong [`global_lstm.py:27`](../backend/app/forecasting/global_lstm.py#L27) và [`global_lstm.py:42`](../backend/app/forecasting/global_lstm.py#L42)–[`global_lstm.py:47`](../backend/app/forecasting/global_lstm.py#L47) | Shape invariants | Not started |
| A | Derivative, gradient, chain rule | FOUNDATION | `[ACTIVE_PATH]` PyTorch autograd qua `objective.backward()` tại [`global_lstm.py:152`](../backend/app/forecasting/global_lstm.py#L152)–[`global_lstm.py:155`](../backend/app/forecasting/global_lstm.py#L155); công thức chain rule `[NOT_IN_CODE]` | Hàm, đạo hàm một biến | Not started |
| A | Gradient clipping | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `clip_grad_norm_` tại [`global_lstm.py:154`](../backend/app/forecasting/global_lstm.py#L154) | Gradient, norm | Not started |
| A | Probability, logits, softmax | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` logits và `softmax` tại [`global_lstm.py:44`](../backend/app/forecasting/global_lstm.py#L44), [`global_lstm.py:183`](../backend/app/forecasting/global_lstm.py#L183) | Vector, exp | Not started |
| A | Mean, variance, standard deviation | FOUNDATION | `[ACTIVE_PATH]` rolling std và RMSE tại [`price_features.py:25`](../backend/app/features/price_features.py#L25), [`evaluator.py:18`](../backend/app/forecasting/evaluator.py#L18) | Summation, square | Not started |
| A | Numerical error, NaN, Inf, finite checks | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `np.isfinite`, reject nonfinite trong [`global_lstm.py:22`](../backend/app/forecasting/global_lstm.py#L22), [`global_lstm.py:166`](../backend/app/forecasting/global_lstm.py#L166) | Floating point | Not started |
| A | Matrix inverse / closed-form OLS derivation | FOUNDATION | `[NOT_IN_CODE]` LinearRegression API được gọi nhưng không có derivation thủ công | Matrix multiplication | Not started |
| A | Hessian, second-order optimization | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` | Gradient | Not started |

### B — Data Engineering cho ML

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| B | Dataset, sample, feature, label, target | FOUNDATION | `[ACTIVE_PATH]` Gold tạo feature/target tại [`feature_engineering.py:86`](../backend/app/features/feature_engineering.py#L86)–[`feature_engineering.py:108`](../backend/app/features/feature_engineering.py#L108), `SequenceDataset` tại [`dataset.py:10`](../backend/app/forecasting/dataset.py#L10) | DataFrame, row/column | Not started |
| B | Bronze/Silver/Gold medallion layers | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`lakehouse/pipeline.py:4`](../backend/app/lakehouse/pipeline.py#L4)–[`lakehouse/pipeline.py:25`](../backend/app/lakehouse/pipeline.py#L25), Gold consumer tại [`gold.py:27`](../backend/app/lakehouse/gold.py#L27) | ETL, schema | Not started |
| B | Schema/contract/type normalization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` Bronze schema [`bronze.py:27`](../backend/app/lakehouse/bronze.py#L27)–[`bronze.py:39`](../backend/app/lakehouse/bronze.py#L39), Gold contracts/schema modules | Data types, missingness | Not started |
| B | Missing values and warmup rows | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `dropna` trong [`trainer.py:87`](../backend/app/forecasting/trainer.py#L87)–[`trainer.py:99`](../backend/app/forecasting/trainer.py#L99), `drop_warmup_rows` tại [`feature_engineering.py:138`](../backend/app/features/feature_engineering.py#L138)–[`feature_engineering.py:141`](../backend/app/features/feature_engineering.py#L141) | Rolling windows, NaN | Not started |
| B | Scaling / normalization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `StandardScaler` fit trong train tại [`linear_regression.py:29`](../backend/app/forecasting/linear_regression.py#L29)–[`linear_regression.py:47`](../backend/app/forecasting/linear_regression.py#L47); LSTM `MinMaxScaler` import/use trong [`lstm.py:10`](../backend/app/forecasting/lstm.py#L10) | Mean/std, train split | Not started |
| B | Fixed-unit encoding and clipping | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` global model encode tại [`global_lstm.py:19`](../backend/app/forecasting/global_lstm.py#L19)–[`global_lstm.py:27`](../backend/app/forecasting/global_lstm.py#L27) | Missing values, scale | Not started |
| B | Transformation: return, log-return, pct-change | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`price_features.py:17`](../backend/app/features/price_features.py#L17)–[`price_features.py:23`](../backend/app/features/price_features.py#L23), global targets [`global_lstm.py:73`](../backend/app/forecasting/global_lstm.py#L73)–[`global_lstm.py:87`](../backend/app/forecasting/global_lstm.py#L87) | Time ordering, logarithm | Not started |
| B | Feature engineering and selection | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`feature_engineering.py:46`](../backend/app/features/feature_engineering.py#L46)–[`feature_engineering.py:127`](../backend/app/features/feature_engineering.py#L127), feature lists in [`core/constants.py`](../backend/app/core/constants.py) | Domain features, target | Not started |
| B | Feature leakage prevention | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` target shift tại [`target_features.py:10`](../backend/app/features/target_features.py#L10)–[`target_features.py:24`], Gold docstring tại [`gold.py:1`](../backend/app/lakehouse/gold.py#L1) | Temporal order, target | Not started |
| B | Train/validation/test split | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`preprocessing.py:27`](../backend/app/forecasting/preprocessing.py#L27)–[`preprocessing.py:63`], trainer calls it tại [`trainer.py:213`](../backend/app/forecasting/trainer.py#L213)–[`trainer.py:253`](../backend/app/forecasting/trainer.py#L253) | Chronological ordering | Not started |
| B | Walk-forward split/evaluation | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` ARIMA walk-forward [`arima.py:89`](../backend/app/forecasting/arima.py#L89)–[`arima.py:126`]; strategy report via batch script [`run_scheduled_job.py:119`](../backend/scripts/run_scheduled_job.py#L119)–[`run_scheduled_job.py:177`] | Time split, online update | Not started |
| B | Data version, snapshot, lineage | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` Gold manifests/version attrs [`gold.py:64`](../backend/app/lakehouse/gold.py#L64)–[`gold.py:69`], catalog pin in [`run_scheduled_job.py:85`](../backend/scripts/run_scheduled_job.py#L85)–[`run_scheduled_job.py:92`] | Lakehouse layers | Not started |
| B | Feature store / online feature serving | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy feature store độc lập; Gold và recomputation được dùng | Data pipeline | Not started |

### C — Machine Learning

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| C | Supervised learning | FOUNDATION | `[ACTIVE_PATH]` next-close target + `fit(X,y)` trong các model | Features, labels | Not started |
| C | Unsupervised learning | FOUNDATION | `[NOT_IN_CODE]` Không thấy clustering hoặc representation learning không giám sát | Vectors, distance | Not started |
| C | Regression | FOUNDATION | `[ACTIVE_PATH]` Linear Regression và ARIMA price forecast | Target liên tục | Not started |
| C | Hypothesis/function mapping | FOUNDATION | `[ACTIVE_PATH]` model `predict` contracts tại [`base.py:14`](../backend/app/forecasting/base.py#L14)–[`base.py:38`]; hypothesis notation `[NOT_IN_CODE]` | Functions, regression | Not started |
| C | Parameters vs hyperparameters vs config | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` model parameters trong PyTorch/sklearn; hyperparameters tại [`lstm.py:35`](../backend/app/forecasting/lstm.py#L35)–[`lstm.py:44`]; app config tại [`core/config.py`](../backend/app/core/config.py) | Model lifecycle | Not started |
| C | Loss/objective | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` global composite loss tại [`global_lstm.py:52`](../backend/app/forecasting/global_lstm.py#L52)–[`global_lstm.py:66`]; tabular metrics không phải training loss | Regression, gradients | Not started |
| C | Optimization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` AdamW/zero_grad/backward/step tại [`global_lstm.py:139`](../backend/app/forecasting/global_lstm.py#L139)–[`global_lstm.py:155`] | Loss, gradient | Not started |
| C | Regularization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` Dropout trong [`lstm_network.py:32`](../backend/app/forecasting/lstm_network.py#L32)–[`lstm_network.py:34`], gradient clipping và early stopping global | Overfitting | Not started |
| C | Generalization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` hold-out metrics và independent evaluation model tại [`model_registry.py:97`](../backend/app/forecasting/model_registry.py#L97)–[`model_registry.py:116`] | Split, metrics | Not started |
| C | Hyperparameter tuning | ADVANCED_WITHIN_SCOPE | `[DEFINED_ONLY]` config/extra params được nhận; không thấy search framework production | Hyperparameters, validation | Not started |
| C | Baseline comparison | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` naive baseline được tính trong predictor tại [`predictor.py:280`](../backend/app/forecasting/predictor.py#L280)–[`predictor.py:298`] | MAE, hold-out | Not started |
| C | Bias/variance trade-off | FOUNDATION | `[NOT_IN_CODE]` Không có phân tích bias-variance riêng | Generalization | Not started |

### D — Regression Models

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| D | Linear Regression | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`linear_regression.py:24`](../backend/app/forecasting/linear_regression.py#L24)–[`linear_regression.py:62`], trainer branch tại [`trainer.py`](../backend/app/forecasting/trainer.py) | Regression, scaling | Not started |
| D | Coefficients and intercept | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` delegated to sklearn `LinearRegression`; no explicit coefficient report in matrix response | OLS | Not started |
| D | StandardScaler and train-only fitting | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`linear_regression.py:45`](../backend/app/forecasting/linear_regression.py#L45)–[`linear_regression.py:61`] | Mean/std, leakage | Not started |
| D | Residuals | FOUNDATION | `[DEFINED_ONLY]` evaluation metrics exist but residual diagnostics are not exposed as a dedicated production artifact | Prediction error | Not started |
| D | Ridge/Lasso/Elastic Net | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy implementation hoặc registry model | Linear algebra, regularization | Not started |
| D | Polynomial regression | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` | Linear regression | Not started |
| D | Regression evaluation | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` MAE/RMSE/MAPE/directional accuracy tại [`evaluator.py:10`](../backend/app/forecasting/evaluator.py#L10)–[`evaluator.py:68`] | Residuals, baseline | Not started |

### E — Time Series Forecasting

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| E | Temporal dependency and ordering | FOUNDATION | `[ACTIVE_PATH]` sort timestamp trong [`preprocessing.py:43`](../backend/app/forecasting/preprocessing.py#L43)–[`preprocessing.py:59`] | Time index | Not started |
| E | Trend | FOUNDATION | `[ACTIVE_PATH]` technical trend features/composites; trend decomposition `[NOT_IN_CODE]` | Rolling stats | Not started |
| E | Seasonality | FOUNDATION | `[NOT_IN_CODE]` Không thấy decomposition/seasonal model; calendar features có thể tồn tại nhưng chưa đủ bằng chứng forecasting path | Time index | Not started |
| E | Stationarity | CORE_IMPLEMENTATION | `[DEFINED_ONLY]` ARIMA được định nghĩa; không thấy active stationarity test/diagnostic trong training path | Autocorrelation, differencing | Not started |
| E | Autocorrelation | FOUNDATION | `[NOT_IN_CODE]` Không thấy ACF/PACF calculation trong active forecast path | Lag, covariance | Not started |
| E | Lag features | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` close/return/volume lags tại [`price_features.py:29`](../backend/app/features/price_features.py#L29)–[`price_features.py:33`] | Temporal dependency | Not started |
| E | Differencing | CORE_IMPLEMENTATION | `[DEFINED_ONLY]` ARIMA `d` tồn tại qua order nhưng không có bước differencing thủ công trong source đã audit | Stationarity | Not started |
| E | Rolling statistics | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` rolling std/min/max/mean tại [`price_features.py:25`](../backend/app/features/price_features.py#L25)–[`price_features.py:28`] | Window, NaN | Not started |
| E | Windowing/sliding sequences | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`dataset.py:25`](../backend/app/forecasting/dataset.py#L25)–[`dataset.py:38`] và global `WINDOW=20` | Tensor shapes | Not started |
| E | One-step horizon | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` target next bar tại [`target_features.py:15`](../backend/app/features/target_features.py#L15)–[`target_features.py:17`] | Shift | Not started |
| E | Multi-step horizon | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` recursive `forecast_ahead` tại [`multistep.py:216`](../backend/app/forecasting/multistep.py#L216)–[`multistep.py:229`]; ARIMA direct forecast tại [`arima.py:52`](../backend/app/forecasting/arima.py#L52)–[`arima.py:67`] | One-step, error compounding | Not started |
| E | Forecast origin and cutoff | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` trainer `end_date`/target cutoff tại [`trainer.py:127`](../backend/app/forecasting/trainer.py#L127)–[`trainer.py:193`] | Leakage, snapshots | Not started |
| E | Error compounding in recursive forecast | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` documented/implemented in [`multistep.py:41`](../backend/app/forecasting/multistep.py#L41)–[`multistep.py:53`] | Multi-step | Not started |

### F — ARIMA

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| F | AR component | FOUNDATION | `[ACTIVE_PATH]` ARIMA model from statsmodels tại [`arima.py:10`](../backend/app/forecasting/arima.py#L10), nhưng công thức AR không viết riêng | Lag, regression | Not started |
| F | I / differencing component | FOUNDATION | `[ACTIVE_PATH]` order `(p,d,q)` configurable tại [`arima.py:28`](../backend/app/forecasting/arima.py#L28)–[`arima.py:47`]; differencing details delegated to statsmodels | Stationarity | Not started |
| F | MA component | FOUNDATION | `[ACTIVE_PATH]` model order passed to statsmodels; no manual innovation derivation | Residuals | Not started |
| F | p/d/q order | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`arima.py:28`](../backend/app/forecasting/arima.py#L28)–[`arima.py:47`] | AR/I/MA | Not started |
| F | Fit and state update | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `.fit`, `.extend`, `.append(refit=False)` tại [`arima.py:35`](../backend/app/forecasting/arima.py#L35)–[`arima.py:87`] | Time series state | Not started |
| F | One-step walk-forward | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`arima.py:89`](../backend/app/forecasting/arima.py#L89)–[`arima.py:126`] | Hold-out split | Not started |
| F | Residual diagnostics | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy ACF/PACF/Ljung–Box hoặc residual plot trong active model path | Residuals, autocorrelation | Not started |
| F | Order selection (AIC/BIC/grid search) | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy auto-order search; order lấy từ config/extra params | Likelihood, validation | Not started |
| F | ARIMA assumptions and failure modes | ADVANCED_WITHIN_SCOPE | `[DEFINED_ONLY]` exceptions/validation có, nhưng assumption audit không phải artifact riêng | Stationarity, residuals | Not started |

### G — Deep Learning

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| G | Neuron, layer, weight, bias | FOUNDATION | `[ACTIVE_PATH]` `nn.Linear` và LSTM layers tại [`lstm_network.py:25`](../backend/app/forecasting/lstm_network.py#L25)–[`lstm_network.py:34`] | Vectors, matrix | Not started |
| G | Activation functions | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` ReLU-family `softplus` trong [`global_lstm.py:44`](../backend/app/forecasting/global_lstm.py#L44)–[`global_lstm.py:47`]; sigmoid/tanh internal to `nn.LSTM`; explicit activation survey `[NOT_IN_CODE]` | Neuron, derivative | Not started |
| G | Initialization and random seed | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `torch.manual_seed` tại [`global_lstm.py:136`](../backend/app/forecasting/global_lstm.py#L136), global seed tại [`trainer.py:162`](../backend/app/forecasting/trainer.py#L162); custom initialization `[NOT_IN_CODE]` | Randomness | Not started |
| G | Normalization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` StandardScaler/MinMaxScaler; BatchNorm/LayerNorm `[NOT_IN_CODE]` | Scaling | Not started |
| G | Forward pass | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `forward` trong [`lstm_network.py:37`](../backend/app/forecasting/lstm_network.py#L37)–[`lstm_network.py:43`] và [`global_lstm.py:40`](../backend/app/forecasting/global_lstm.py#L40)–[`global_lstm.py:47`] | Tensor shape | Not started |
| G | Backward pass / computational graph | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `objective.backward()` tại [`global_lstm.py:152`](../backend/app/forecasting/global_lstm.py#L152) | Chain rule, loss | Not started |
| G | Loss functions | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` Smooth L1, quantile loss, cross entropy tại [`global_lstm.py:61`](../backend/app/forecasting/global_lstm.py#L61)–[`global_lstm.py:66`]; tabular models use metric evaluation | Regression, probability | Not started |
| G | Optimizer | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` AdamW tại [`global_lstm.py:139`](../backend/app/forecasting/global_lstm.py#L139) | Gradient | Not started |
| G | Batch, epoch, iteration | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` loop epoch/batches tại [`global_lstm.py:144`](../backend/app/forecasting/global_lstm.py#L144)–[`global_lstm.py:155`] | Dataset, optimizer | Not started |
| G | Early stopping / checkpoint selection | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` validation score, patience, best state tại [`global_lstm.py:156`](../backend/app/forecasting/global_lstm.py#L156)–[`global_lstm.py:176`] | Validation, loss | Not started |
| G | Dropout regularization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`lstm_network.py:30`](../backend/app/forecasting/lstm_network.py#L30)–[`lstm_network.py:34`] | Overfitting | Not started |
| G | BatchNorm, LayerNorm, weight decay | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy BatchNorm/LayerNorm; AdamW được dùng nhưng weight-decay trade-off chưa được expose riêng | Normalization, regularization | Not started |
| G | GPU/device management | CORE_IMPLEMENTATION | `[DEFINED_ONLY]` PyTorch model code hiện rõ CPU-compatible; không có active GPU training evidence trong audit | Tensor/device | Not started |

### H — RNN và LSTM

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| H | Recurrent step and hidden state | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `nn.LSTM` output/hidden tại [`lstm_network.py:37`](../backend/app/forecasting/lstm_network.py#L37)–[`lstm_network.py:40`] | Tensor, recurrence | Not started |
| H | Cell state | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` LSTM returns `(hidden, cell)`; cell is discarded in [`lstm_network.py:39`](../backend/app/forecasting/lstm_network.py#L39) | Hidden state | Not started |
| H | Input/forget/output gates | FOUNDATION | `[ACTIVE_PATH]` gates exist inside PyTorch `nn.LSTM`; gate equations `[NOT_IN_CODE]` | Sigmoid, cell state | Not started |
| H | BPTT | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` implicit through `backward()`; no explicit unrolled BPTT code | Chain rule, recurrence | Not started |
| H | Vanishing/exploding gradients | FOUNDATION | `[ACTIVE_PATH]` mitigation via LSTM architecture and gradient clipping; diagnosis artifact `[NOT_IN_CODE]` | BPTT, gradients | Not started |
| H | Sequence tensor layout | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `batch_first=True` and sliding windows | Batch/window | Not started |
| H | Univariate next-close LSTM | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`lstm.py:27`](../backend/app/forecasting/lstm.py#L27)–[`lstm.py:31`] and `LSTMNetwork` | H concepts, scaling | Not started |
| H | Dropout between LSTM layers | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` conditional dropout at [`lstm_network.py:25`](../backend/app/forecasting/lstm_network.py#L25)–[`lstm_network.py:33`] | Layers, regularization | Not started |

### I — Global LSTM

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| I | Shared weights across symbols | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `Samples` groups symbols but one `GlobalLSTM` is trained tại [`global_lstm.py:91`](../backend/app/forecasting/global_lstm.py#L91)–[`global_lstm.py:120`] và [`global_lstm.py:138`](../backend/app/forecasting/global_lstm.py#L138) | Multi-symbol panel | Not started |
| I | Availability/missing-data mask | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `mask=np.isfinite(values)` and concatenation tại [`global_lstm.py:19`](../backend/app/forecasting/global_lstm.py#L19)–[`global_lstm.py:27`] | Missingness, tensor | Not started |
| I | Zero imputation plus mask semantics | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `np.where(mask, ..., 0)` tại [`global_lstm.py:27`](../backend/app/forecasting/global_lstm.py#L27) | Mask, scaling | Not started |
| I | Multi-horizon head | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `HORIZONS=(1,5,10,20)` và head reshape tại [`global_lstm.py:8`](../backend/app/forecasting/global_lstm.py#L8), [`global_lstm.py:31`](../backend/app/forecasting/global_lstm.py#L31)–[`global_lstm.py:47`] | LSTM output, horizon | Not started |
| I | Quantiles / uncertainty bands | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` p10/p50/p90 construction tại [`global_lstm.py:42`](../backend/app/forecasting/global_lstm.py#L42)–[`global_lstm.py:47`], forecast conversion tại [`global_lstm.py:180`](../backend/app/forecasting/global_lstm.py#L180)–[`global_lstm.py:192`] | Probability, log-return | Not started |
| I | Direction classification head | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` logits + cross entropy tại [`global_lstm.py:52`](../backend/app/forecasting/global_lstm.py#L52)–[`global_lstm.py:66`] | Classification, loss | Not started |
| I | Multi-task loss balancing | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` return/path/quantile + classification + volatility terms; horizon weights tại [`global_lstm.py:55`](../backend/app/forecasting/global_lstm.py#L55)–[`global_lstm.py:66`] | Losses, horizons | Not started |
| I | Global retrain and activation | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` scheduled `global-retrain` tại [`run_scheduled_job.py:187`](../backend/scripts/run_scheduled_job.py#L187)–[`run_scheduled_job.py:205`] | Artifact lifecycle | Not started |
| I | Global LSTM active daily publication | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` DAG gọi `global-forecast` tại [`lakehouse_daily.py:134`](../orchestration/dags/lakehouse_daily.py#L134); model activation/retrain là lịch riêng | Batch, publication | Not started |

### J — Training, Evaluation và Diagnostics

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| J | Training loop | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` tabular trainer [`trainer.py:127`](../backend/app/forecasting/trainer.py#L127)–[`trainer.py:253`]; global loop [`global_lstm.py:144`](../backend/app/forecasting/global_lstm.py#L144)–[`global_lstm.py:176`] | C, G | Not started |
| J | Reproducibility / seed | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`trainer.py:162`](../backend/app/forecasting/trainer.py#L162), global seed and `torch.manual_seed` | Randomness | Not started |
| J | Checkpoint and model artifact | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` model save/load in [`model_registry.py:45`](../backend/app/forecasting/model_registry.py#L45)–[`model_registry.py:93`], model-specific save methods | Serialization, versioning | Not started |
| J | Hold-out evaluation | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `evaluate_forecast` and chronological test split | Metrics, leakage | Not started |
| J | MAE | FOUNDATION | `[ACTIVE_PATH]` [`evaluator.py:10`](../backend/app/forecasting/evaluator.py#L10)–[`evaluator.py:13`] | Absolute error | Not started |
| J | RMSE | FOUNDATION | `[ACTIVE_PATH]` [`evaluator.py:16`](../backend/app/forecasting/evaluator.py#L16)–[`evaluator.py:21`] | Squared error | Not started |
| J | MAPE and zero denominator handling | FOUNDATION | `[ACTIVE_PATH]` [`evaluator.py:24`](../backend/app/forecasting/evaluator.py#L24)–[`evaluator.py:31`] | Relative error | Not started |
| J | Directional accuracy | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`evaluator.py:34`](../backend/app/forecasting/evaluator.py#L34)–[`evaluator.py:48`] | Previous close, sign | Not started |
| J | Baseline and model comparison | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` naive baseline in predictor; compare endpoint at [`forecasting.py:55`](../backend/app/api/v1/endpoints/forecasting.py#L55)–[`forecasting.py:62`] | Metrics, hold-out | Not started |
| J | Overfitting/underfitting | FOUNDATION | `[ACTIVE_PATH]` early stopping/dropout/hold-out mitigate overfit; no explicit bias-variance report | Generalization | Not started |
| J | Error analysis / chart alignment | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` holdout history and forecast separation tại [`predictor.py:129`](../backend/app/forecasting/predictor.py#L129)–[`predictor.py:224`] | Horizon, metrics | Not started |
| J | Ablation study | ADVANCED_WITHIN_SCOPE | `[EXP_OR_TEST]` có benchmark/audit scripts nhưng không thấy active ablation protocol cho model claims | Experimental design | Not started |
| J | Drift detection | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy active statistical/model drift detector | Distribution shift | Not started |
| J | Calibration / prediction interval coverage | ADVANCED_WITHIN_SCOPE | `[DEFINED_ONLY]` global quantiles tồn tại; không thấy calibration coverage report | Quantiles, uncertainty | Not started |

### K — Thư viện hỗ trợ

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| K | Python modules, typing, dataclass | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` xuyên suốt app; ví dụ [`preprocessing.py:13`](../backend/app/forecasting/preprocessing.py#L13)–[`preprocessing.py:23`] | Python basics | Not started |
| K | NumPy arrays/dtype/finite | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` evaluator, preprocessing, global LSTM | Array shape | Not started |
| K | Pandas DataFrame/groupby/shift/rolling | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` feature engineering và target modules | Tabular data | Not started |
| K | Scikit-learn LinearRegression | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`linear_regression.py:11`](../backend/app/forecasting/linear_regression.py#L11)–[`linear_regression.py:47`] | Regression | Not started |
| K | Scikit-learn StandardScaler/MinMaxScaler | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` linear and LSTM implementations | Scaling | Not started |
| K | PyTorch Module/Tensor/DataLoader | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`lstm.py:10`](../backend/app/forecasting/lstm.py#L10)–[`lstm.py:23`], [`lstm_network.py:10`](../backend/app/forecasting/lstm_network.py#L10)–[`lstm_network.py:43`] | Tensor, neural nets | Not started |
| K | PyTorch train/eval/inference mode | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `model.train()`, `model.eval()`, `torch.inference_mode()` in global and predictor paths | Training loop | Not started |
| K | Statsmodels ARIMA | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`arima.py:10`](../backend/app/forecasting/arima.py#L10)–[`arima.py:47`] | Time series | Not started |
| K | Joblib/JSON/Parquet serialization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` model save/load and lakehouse manifests | Artifacts, schema | Not started |
| K | Spark | ADVANCED_WITHIN_SCOPE | `[DEFINED_ONLY]` `GoldLayer` conditionally uses Spark at [`gold.py:59`](../backend/app/lakehouse/gold.py#L59)–[`gold.py:64`]; active deployment depends on config | DataFrame semantics | Not started |
| K | Device/dtype/version pitfalls | ADVANCED_WITHIN_SCOPE | `[DEFINED_ONLY]` lazy LSTM import catches Windows DLL issue tại [`model_registry.py:23`](../backend/app/forecasting/model_registry.py#L23)–[`model_registry.py:30`]; systematic compatibility lesson `[NOT_IN_CODE]` | PyTorch runtime | Not started |

### L — Forecasting System Integration

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| L | Model artifact | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` save/load model + scaler + metadata; [`linear_regression.py:78`](../backend/app/forecasting/linear_regression.py#L78)–[`linear_regression.py:101`] | Serialization, preprocessing | Not started |
| L | Model registry | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` filesystem registry [`model_registry.py:34`](../backend/app/forecasting/model_registry.py#L34)–[`model_registry.py:93`] | Artifact, metadata | Not started |
| L | Preprocessing consistency | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` saved scaler and feature names reused in predict tại [`linear_regression.py:54`](../backend/app/forecasting/linear_regression.py#L54)–[`linear_regression.py:62`] | Scaling, feature schema | Not started |
| L | Feature/model contract | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` expected feature names validated tại [`multistep.py:242`](../backend/app/forecasting/multistep.py#L242)–[`multistep.py:247`] | Feature selection | Not started |
| L | API train/predict | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` [`forecasting.py:28`](../backend/app/api/v1/endpoints/forecasting.py#L28)–[`forecasting.py:44`] | Service layer, validation | Not started |
| L | Batch orchestration | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` Airflow DAG + scheduled worker | DAG dependencies | Not started |
| L | Publication/snapshot pinning | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` catalog pin and approved snapshot in batch; Gold rejects unmanaged writes at [`gold.py:90`](../backend/app/lakehouse/gold.py#L90)–[`gold.py:93`] | Versioning, contracts | Not started |
| L | Forecast persistence / prediction ledger | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` next-session store endpoint tại [`forecasting.py:84`](../backend/app/api/v1/endpoints/forecasting.py#L84)–[`forecasting.py:101`], database repositories, publication endpoints | API, DB | Not started |
| L | Settlement against realized close | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` scheduled settlement calls `score_all` tại [`run_scheduled_job.py:213`](../backend/scripts/run_scheduled_job.py#L213)–[`run_scheduled_job.py:220`]; scoring service exists | Time cutoff, metrics | Not started |
| L | Backtesting vs live publication distinction | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` API docs distinguish hold-out backtest and published rows tại [`forecasting.py:222`](../backend/app/api/v1/endpoints/forecasting.py#L222)–[`forecasting.py:249`] | Evaluation, ledger | Not started |
| L | Data staleness / freshness gate | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` predictor suppresses stale future forecast tại [`predictor.py:226`](../backend/app/forecasting/predictor.py#L226)–[`predictor.py:233`]; quality/freshness stages in batch | Timestamps, market calendar | Not started |
| L | Security/access boundary for training | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` token gate tại [`forecasting.py:19`](../backend/app/api/v1/endpoints/forecasting.py#L19)–[`forecasting.py:24`] | HTTP/API basics | Not started |
| L | Streaming inference | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Runtime là EOD/batch; không thấy streaming model-serving path | Batch vs streaming | Not started |
| L | Online learning / model drift retraining | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Có scheduled retrain cho Global LSTM, nhưng không có online update/drift-triggered retrain general path | Retraining, drift | Not started |
| L | Explainability / SHAP | ADVANCED_WITHIN_SCOPE | `[NOT_IN_CODE]` Không thấy SHAP/feature attribution trong production path | Model interpretation | Not started |

## 4. Bổ sung audit sau đối chiếu runtime

Các điểm dưới đây được đối chiếu thêm với API pipeline, backtesting và frontend; chúng mở rộng coverage chứ không thay đổi quy ước trạng thái ở trên.

| Domain | Sub-Concept | Depth | Code Status + File/Symbol | Prerequisites | Learning Status |
|---|---|---|---|---|---|
| B | Bronze ingestion và lineage | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` API pipeline gọi `LakehousePipeline.run` tại [`backend/app/api/v1/endpoints/pipeline.py:115`](../backend/app/api/v1/endpoints/pipeline.py#L115)–[`pipeline.py:156`](../backend/app/api/v1/endpoints/pipeline.py#L156); per-symbol ingestion ghi lineage tại [`backend/app/pipelines/orchestrator.py:42`](../backend/app/pipelines/orchestrator.py#L42)–[`orchestrator.py:81`](../backend/app/pipelines/orchestrator.py#L81) | Schema, storage | Not started |
| B | Silver validation, quarantine, deduplication và session canonicalization | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` `transform_to_silver` tại [`backend/app/pipelines/orchestrator.py:146`](../backend/app/pipelines/orchestrator.py#L146)–[`orchestrator.py:178`](../backend/app/pipelines/orchestrator.py#L178), Silver quality path và session/timezone modules | Data quality, datetime | Not started |
| B | Managed pipeline vs direct pipeline contract | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` managed `batch_flow.STAGES` tại [`backend/app/services/batch_flow.py:26`](../backend/app/services/batch_flow.py#L26)–[`batch_flow.py:35`](../backend/app/services/batch_flow.py#L35); direct `/pipeline/run` bị chặn khi catalog managed enabled tại [`backend/app/api/v1/endpoints/pipeline.py:134`](../backend/app/api/v1/endpoints/pipeline.py#L134)–[`pipeline.py:136`](../backend/app/api/v1/endpoints/pipeline.py#L136) | Versioning, publication | Not started |
| E | Trading calendar/session alignment | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` forecasting sessions, market hours và settlement/scoring paths được gọi từ predictor/publication services | Timestamp, timezone | Not started |
| J | Empirical uncertainty/residual quantiles | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` uncertainty/predictor paths tạo band; Global LSTM có p10/p50/p90; calibration coverage vẫn `[NOT_IN_CODE]` | Residuals, quantiles | Not started |
| L | Backtesting execution, fee, slippage và buy-and-hold benchmark | ADVANCED_WITHIN_SCOPE | `[ACTIVE_PATH]` [`backend/app/backtesting/engine.py:55`](../backend/app/backtesting/engine.py#L55)–[`engine.py:133`](../backend/app/backtesting/engine.py#L133) dời tín hiệu sang nến kế tiếp và mô phỏng friction/benchmark | Time ordering, portfolio | Not started |
| L | Frontend/API semantic separation | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` frontend gọi `/forecast/predict`, `/forecast/published`, `/forecast/verified` với ý nghĩa khác nhau tại [`frontend/src/api/forecasting.ts:49`](../frontend/src/api/forecasting.ts#L49)–[`forecasting.ts:114`](../frontend/src/api/forecasting.ts#L114) | API, persistence | Not started |
| L | UI route and agent integration | CORE_IMPLEMENTATION | `[ACTIVE_PATH]` frontend routes và agent API; cần truy vết UI → API → service trước khi khẳng định demo | React, HTTP | Not started |

## 5. Dependency conflicts và lỗ hổng cần nêu thẳng

### 4.1. Conflicts cần kiểm tra khi học

1. **Có nhiều forecasting path, không phải mọi path cùng mức active.** Daily DAG gọi `universe-forecast --no-train` với `linear_regression,arima,lstm` ([`lakehouse_daily.py:132`](../orchestration/dags/lakehouse_daily.py#L132)–[`lakehouse_daily.py:135`](../orchestration/dags/lakehouse_daily.py#L135)). Việc dự báo dùng được model nào phụ thuộc registry/artifact tồn tại; không được suy ra rằng mỗi lần batch đều train lại.
2. **Global LSTM khác LSTM next-close.** `backend/app/forecasting/lstm.py` là mô hình một mã, một bước; `global_lstm.py` là panel nhiều mã, mask, multi-horizon và loss đa nhiệm. Không gộp chúng thành “LSTM của hệ thống”.
3. **ARIMA có hai nghĩa horizon.** `ARIMAForecastModel.predict` có thể forecast nhiều bước, nhưng `evaluate` dùng walk-forward one-step ([`arima.py:89`](../backend/app/forecasting/arima.py#L89)–[`arima.py:171`]). Khi học phải tách rõ quantity được đo và quantity được hiển thị.
4. **Gold có target tương lai nhưng feature không được dùng target.** `build_gold_features` gọi `add_target_features` ([`feature_engineering.py:92`](../backend/app/features/feature_engineering.py#L92)–[`feature_engineering.py:96`]); trainer tiếp tục chọn feature columns và drop NaN. Cần audit feature list để bảo đảm không đưa cột `target_*` vào input.
5. **Metrics training-time và metrics chart có hai nguồn.** Registry lưu metric hold-out; predictor có thể tính lại trên history đang hiển thị. Khi bảo vệ cần nói rõ metric source, không gọi mọi metric là “độ chính xác live”.
6. **Global retrain và daily global forecast tách lịch.** Retrain chạy trong DAG thứ bảy đầu tháng ([`lakehouse_daily.py:141`](../orchestration/dags/lakehouse_daily.py#L141)–[`lakehouse_daily.py:151`]); daily forecast chạy trong DAG EOD. Artifact active phải được truy vết qua activation/version.

### 4.2. Lỗ hổng nền tảng ưu tiên cao

- Chưa có bằng chứng active cho **stationarity test, ACF/PACF, residual diagnostics, ARIMA order selection**.
- Chưa có **hyperparameter search protocol**, ablation study production, calibration coverage, drift detector hoặc explainability artifact.
- **Seasonality decomposition** và unsupervised learning không hiện diện trong code forecasting đã audit.
- Có quantiles trong Global LSTM nhưng chưa thấy bằng chứng về **coverage calibration**; không được gọi đó là confidence interval đã được hiệu chuẩn.
- Có Spark integration hook nhưng mức active phụ thuộc config/runtime; cần học cách phân biệt “code path conditional” và “đã chạy trong deployment”.
- Chưa xác nhận bằng runtime execution trong audit này rằng tất cả artifacts/registry của từng symbol đều đang tồn tại; các kết luận về artifact cụ thể phải đọc filesystem/runtime state tương ứng.

## 5. Thứ tự học đề xuất

Nên đi theo dependency thay vì bắt đầu từ LSTM:

1. **Dữ liệu thời gian và leakage:** Bronze/Silver/Gold, timestamp, feature/target, shift, rolling, missing/warmup, chronological split, walk-forward.
2. **Toán và supervised regression:** vector/matrix/tensor shape, scaling, Linear Regression, loss/metrics, baseline, residuals.
3. **Forecasting cổ điển:** lag, stationarity, differencing, AR/MA, p/d/q, ARIMA walk-forward và diagnostics.
4. **Deep learning nền:** neuron/layer, forward/backward, gradient, optimizer, batch/epoch/iteration, regularization.
5. **RNN/LSTM:** hidden/cell state, gates, BPTT, sequence shape, one-step model và recursive horizon.
6. **Global LSTM:** panel nhiều mã, mask, multi-horizon, quantile, multi-task loss.
7. **Integration/defense:** artifact/registry, API, DAG, snapshot, publication, settlement, backtest-vs-live, freshness và các giới hạn chưa có trong code.

## 6. Ba bài đầu tiên nên học

### Bài 1 — Từ OHLCV đến một mẫu supervised không leakage

- **Mục tiêu:** tự giải thích Bronze → Silver → Gold; tính tay `return`, `rolling_std_20`, `close_lag_1`, `target_close_next`; chỉ ra vì sao dòng cuối target là NaN.
- **Đọc code:** [`feature_engineering.py:46`](../backend/app/features/feature_engineering.py#L46)–[`feature_engineering.py:127`], [`price_features.py:10`](../backend/app/features/price_features.py#L10)–[`price_features.py:33`], [`target_features.py:10`](../backend/app/features/target_features.py#L10)–[`target_features.py:24`].
- **Gate đạt:** xác định đúng feature tại thời điểm `t`, label tại `t+1`, và không dùng bất kỳ giá tương lai nào trong input.

### Bài 2 — Chronological split, scaling và Linear Regression baseline

- **Mục tiêu:** hiểu `X/y`, train/validation/test theo thời gian, vì sao scaler chỉ fit trên train, MAE/RMSE/MAPE/directional accuracy và naive baseline.
- **Đọc code:** [`preprocessing.py:27`](../backend/app/forecasting/preprocessing.py#L27)–[`preprocessing.py:63`], [`linear_regression.py:24`](../backend/app/forecasting/linear_regression.py#L24)–[`linear_regression.py:75`], [`evaluator.py:10`](../backend/app/forecasting/evaluator.py#L10)–[`evaluator.py:68`].
- **Gate đạt:** tính shape và một prediction thủ công cho một row; giải thích leakage nếu `StandardScaler.fit` trên toàn bộ dữ liệu; so sánh model với last-close baseline.

### Bài 3 — ARIMA walk-forward và ý nghĩa horizon

- **Mục tiêu:** phân biệt one-step evaluation với multi-step forecast; hiểu p/d/q, state update, forecast origin và vì sao phải đưa actual về model sau từng bước khi chấm hold-out.
- **Đọc code:** [`arima.py:21`](../backend/app/forecasting/arima.py#L21)–[`arima.py:171`], [`trainer.py:213`](../backend/app/forecasting/trainer.py#L213)–[`trainer.py:238`], [`predictor.py:189`](../backend/app/forecasting/predictor.py#L189)–[`predictor.py:224`].
- **Gate đạt:** vẽ timeline train → validation → test, chỉ rõ tại mỗi test timestamp model được phép thấy dữ liệu nào, và nêu những diagnostics/order-selection hiện vẫn `[NOT_IN_CODE]`.

## 7. Kết luận coverage

Anchor hiện có coverage triển khai đáng kể cho **data pipeline, feature engineering, chronological training, Linear Regression, ARIMA, LSTM, Global LSTM, evaluation, registry, API, batch orchestration, publication và settlement**. Tuy nhiên coverage implementation không đồng nghĩa coverage kiến thức: các nền tảng như công thức gradient, stationarity diagnostics, residual analysis, order selection, calibration, drift và explainability vẫn cần được dạy minh bạch, trong đó nhiều mục hiện là `[NOT_IN_CODE]`.
