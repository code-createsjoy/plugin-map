# Harness Map 0.6 — port renderer lot-map gốc

Plugin hiển thị workflow trực tiếp trong panel DeepSeek Harness, lấy cảm hứng lot-map. Không sửa frontend/lõi DSH, không có HTML/iframe/server riêng. Mở bằng **Mở Harness Map** dưới khung nhập hoặc panel bên phải → dấu cộng → Harness Map.

## Giao diện

- Mười trạm tròn có icon: You, Model, Memory, Files, Shell, Network, Browser, Agents, Skills, Ngữ cảnh.
- Xanh dương: đang chạy; xanh lá: hoàn tất; đỏ: lỗi; vàng: hủy; xám: chưa ghi nhận/chưa xác nhận. Có chữ/ký hiệu đi kèm, không chỉ dựa vào màu.
- Vòng trung tâm dùng contextPressure gốc DSH: projectedTokens (fallback pressureTokens) chia contextWindow, ghi **ước lượng context đã dùng**, không phải % hoàn thành công việc. Nếu không có dữ liệu thì hiện dấu gạch; xử lý đang chạy có vòng chuyển động riêng. Dữ liệu context/route có thể tạm lệch khi chuyển model.
- Đường có hướng và particle thể hiện dispatch tool, trả kết quả, request tiếp theo và retry thực tế. Chỉ quan sát sự kiện đã commit; không đoán những gì chưa được log.
- Dòng hiện tại cho biết model/tool, tên file rút gọn, bước/lượt, trạng thái và thời gian. Tên file nhạy cảm bị che; lệnh shell, prompt và nội dung file không hiển thị.
- Luôn theo dõi live: không thanh trượt, không Inspecting history và không bấm dòng để đóng băng bản đồ. Hoạt động mới nhất ở trên, lượt đang chạy hiện nhãn running; phía dưới là danh sách16 dòng monospace theo feed lot-map gốc: ký hiệu, trạm, tên thao tác/file và thời gian căn phải; lượt thành công liên tiếp cùng trạm được gộp +N. Dòng chạy hiện running, lỗi đỏ, lượt đã xong mờ nhẹ; hoạt động chạy lâu không bị đẩy mất (tối đa nửa số dòng giữ chỗ, quá nhiều lượt được gộp). Mỗi trạm tròn là nút lọc feed (hỗ trợ chuột, Enter/Space): bấm một lần để lọc trạm, bấm lại hoặc Tất cả để bỏ lọc. Viền trạm chỉ rõ bộ lọc đang chọn, đổi phiên tự bỏ lọc. Map/current summary vẫn live toàn bộ, chỉ danh sách được lọc trước khi gộp dòng. Log có màu đang chạy/hoàn tất/lỗi/hủy/chưa rõ rõ ràng. Không có thao tác bấm khiến bản đồ dừng live. Renderer dùng mã lot-map gốc: pulse đuôi 800ms lúc bắt đầu, ripple 450ms khi tới trạm và pulse ngược khi nhận kết quả; bản0.3.1 thêm vệt sáng chờ lặp2,6s, chỉ ở trạm có hoạt động running (không sinh thêm sự kiện/bộ đếm). Nhánh đang chạy giữ sáng, đường vừa xong giữ3s rồi mờ2s; lỗi vẫn giữ badge theo lịch sử còn lưu. SVG được cập nhật từng phần để hạn chế reset animation; màu chuyển300ms và dòng mới xuất hiện350ms. Khi đang chạy, trạm có halo/vòng lan 1,4s, đồng hồ quanh nút và lõi thở nhanh 1,6s. Các nhịp này do SVG thực thi, không phụ thuộc timer đếm thời gian của danh sách.
- Bỏ toàn bộ dải Most recently loaded skill. Skills chỉ còn là một trạm hoạt động trên bản đồ.

## Chế độ Harness (0.6.0): khung → plugin → chi tiết

Nút **Bản đồ / Harness** trên thanh công cụ chuyển sang chế độ quan sát chính harness DSH đang chạy, theo 3 cấp:

1. **Khung harness**: tổng số plugin và số plugin theo trạng thái (đang chạy, đang chờ/nạp, lỗi, chưa mount, đã tắt), số mục Loader, danh sách agent preset (mặc định, lỗi). Plugin được chia theo tầng: plugin cục bộ `@local`, vòng lặp agent, nhà cung cấp model, tool & năng lực, phiên & log, giao diện client, API của Host, runtime Host, thử nghiệm, dịch vụ lõi. Mỗi thẻ tầng có thanh trạng thái và số lượt gọi/đang chạy trong phiên. Plugin lỗi được liệt kê riêng.
2. **Tầng**: danh sách plugin của tầng, có ô lọc và sắp xếp theo: đang chạy, lỗi, số lượt gọi.
3. **Plugin**: module, tầng, trạng thái, mô tả từ metadata gói, lỗi khởi động (nếu có), các mục Loader, các preset có chứa plugin (bật/tắt/có điều kiện kèm biểu thức), tool mà plugin đăng ký, và hoạt động trong phiên hiện tại (số lượt gọi, đang chạy, lỗi, lần gần nhất, 8 lượt gọi gần đây).

Nguồn dữ liệu là Remote chỉ đọc `pluginInventory/list` của DSH, cùng API với Settings → Plugins. Dữ liệu là ảnh chụp tại một thời điểm: đọc khi mở, khi bấm Làm mới và mỗi 15 giây khi tab đang hiển thị. Chế độ này không bật/tắt hay cài plugin. Liên kết tool → plugin dùng bảng tĩnh đã đối chiếu với mã nguồn DSH 0.2.2-rc.5 (`harness.js`). Nếu nhiều plugin đang nạp cùng có thể đăng ký một tool (ví dụ `bash` và `bash-persistent`), plugin đang chạy được ưu tiên; nếu vẫn còn nhiều thì lượt gọi được tính cho từng plugin và có ghi chú. Dòng hoạt động chỉ giữ tên tool nằm trong danh sách đã biết; mọi tool MCP gộp thành `mcp__*` để không lộ tên server. Plugin không có tool model (UI, service, ngữ cảnh) sẽ không có số lượt gọi. DSH không cung cấp dữ liệu hook/service theo từng plugin nên phần này chưa có.

### Plugin ngay trên bản đồ (0.6.1)

Bấm vào một trạm trên bản đồ (Files, Shell, Model…): danh sách hoạt động được lọc như trước, đồng thời ngay dưới bản đồ hiện bảng **Plugin ở trạm …**. Bảng có số sự kiện đã ghi nhận ở trạm và số đang chạy/hoàn tất/lỗi/hủy, rồi đến từng plugin gắn với trạm kèm số lượt gọi, số đang chạy, số lỗi và trạng thái từ Host. Bấm vào một plugin để mở đầy đủ chi tiết ngay tại chỗ. Plugin gắn với trạm theo hai cách: là chủ của tool đã được gọi ở trạm đó, hoặc nằm trong bảng gói triển khai trạm (`STATION_PACKAGES`, ví dụ LLM client cho Model, compaction cho Memory). Plugin không gọi tool thì hiện "chưa gọi", không tự bịa số lượt. Lượt gọi tool không gắn được với plugin đang nạp sẽ được đếm và ghi chú riêng.

### Icon plugin trên bản đồ (0.6.4)

Bản đồ chỉ hiện plugin **đã thực sự được gọi trong phiên**; plugin chỉ đang nạp mà chưa dùng thì không được vẽ. Mỗi trạm có tối đa 2 icon, ghi tên ngắn kèm số lượt gọi (ví dụ `fs 155`, `pwsh 47`); nếu có thêm plugin được dùng thì gộp thành `+N`. Viền xanh lá là đang chạy, viền đỏ là lỗi; icon nhấp nháy khi có lượt gọi đang chạy. Bấm icon để mở chi tiết plugin ngay dưới bản đồ. Bảng của trạm mặc định cũng chỉ liệt kê plugin đã dùng; nút "Hiện thêm N plugin chưa được dùng" cho xem phần còn lại (kể cả plugin lỗi). Trạm Model, Memory, Ngữ cảnh và You thường không có icon, vì DSH không ghi request model hay context thuộc plugin nào.

### Bản đồ plugin (0.7.0)

Chế độ **Bản đồ** (mặc định) giờ đặt **harness ở giữa**: vòng tròn trung tâm hiện tên model, lượng context đã dùng, và nhịp "đang suy nghĩ" khi model đang chạy. Mỗi **plugin được dùng trong phiên** là một nút nối vào harness:

- Dây đang chạy có dòng chảy và chấm sáng đi từ harness tới plugin (tắt khi hệ thống bật giảm chuyển động); nút đang chạy có quầng sáng; plugin có lỗi có viền đỏ và số lỗi.
- **Bấm vào plugin**: các tool nó đã gọi tỏa ra thành nút con (tool đang chạy nhấp nháy), bên dưới mở bảng tool (thanh theo số lượt gọi) và **việc đã làm**, feed live chỉ còn các bước của plugin đó; "Xem đầy đủ thông tin plugin" mở tab Harness ngay tại plugin.
- Tối đa 10 plugin trên bản đồ, phần còn lại xem ở tab Harness. Không có danh sách plugin thì bảng tool → plugin tĩnh vẫn đặt được các tool.

### Cây công việc của harness (0.9.0)

Chế độ **Bản đồ** giờ là một cây tỏa từ trên xuống, chia 4 tầng, mỗi tầng nằm trong một khung có đánh số. Icon tròn và đường nối vẫn giữ như trước.

```
1 · Người dùng                     (Bạn)
                                     │
2 · Harness · model              (HARNESS) ▶ đang làm gì
                       ┌────────┬────┴────┬────────┐
3 · Việc không dùng plugin   Gọi model  Nạp ngữ cảnh  Nén ngữ cảnh  Gọi lại model
                                     │   (trục chạy giữa các việc)
4 · Plugin đã gọi · N   ┌ FILE ───────┐┌ SHELL ┐┌ WEB ┐┌ SKILL ┐┌ BẠN ┐
                        │ fs fs-search ││ pwsh  ││ web ││ skill ││ todo│
                        └──────────────┘└───────┘└─────┘└───┬───┘└─────┘
                                       tool của plugin đang mở ─ skill → hf-plan
                        ┊ Điều khiển harness · không làm task ┊
                        ┊   Cấu hình plugin    Soi runtime    ┊
```

- Tầng plugin chia theo vai trò. Nhóm làm việc được gom theo loại (File, Shell, Web, Skill, Bạn, Khác), mỗi loại có một gạch mảnh kèm tên loại ngay dưới; trong cùng loại, plugin giữ thứ tự dùng lần đầu. Plugin chỉ cấu hình hoặc soi harness nằm riêng trong hàng nét đứt bên dưới.
- Trục chính luôn chạy qua khe giữa hai loại, không cắt ngang khung nào khi có thể.
- Khi số lượng tăng: không còn giới hạn tổng số plugin, plugin nào cũng nằm đúng loại của nó và hàng tự xuống dòng (6 mỗi hàng). Một loại có hơn 3 plugin chỉ hiện 3 plugin đầu (cùng plugin đang chọn hoặc đang chạy) và một nút **"+N"** nét đứt ngay trong loại đó. Bấm vào thì loại bung ra tại chỗ, bấm lại để thu gọn.
- Plugin đang mở hiện 4 tool gọi nhiều nhất. Nếu còn, bấm **"+N tool · xem hết"** để hiện toàn bộ (6 mỗi hàng), rồi **"Thu gọn tool"** để quay lại.

- Dòng bên cạnh harness cho biết harness đang làm gì: gọi model ở bước nào, chạy tool nào của plugin nào, nén ngữ cảnh, chờ gọi lại model, nạp ngữ cảnh, chuyển kết quả tool cho model, hoặc chờ yêu cầu tiếp theo của bạn.
- Khi harness không gọi plugin nào, map vẫn cho thấy việc nó đang làm ở tầng **Việc không dùng plugin**; nhánh có lỗi ghi số lỗi (✕). Nhánh đang chạy sáng lên và có chấm chạy dọc đường nối. Bấm vào một việc để xem giải thích và lọc feed theo việc đó.
- Bấm vào một plugin để các tool, skill và subagent của nó tỏa ra ở hàng dưới. Cây chỉ dài thêm xuống dưới, bề ngang cố định nên map không bị co giãn.

Plugin bạn tự tạo hoặc tự thêm (0.9.2): tool của nó được giữ tên (chỉ tên dạng định danh đơn giản; tool MCP vẫn gộp làm một, tham số không bao giờ được lưu). Tool được gán cho plugin đã cài có tên khớp với tên tool (`harness_bench_scan` → `@local/harness-bench`); nếu không khớp plugin nào, tool đứng riêng một nút mang tên tool. Các plugin này nằm trong nhóm **Của bạn** (trừ khi tool của nó rõ là việc file, shell hay web), dùng icon riêng của plugin từ inventory DSH (`meta.icon`), không có thì dùng icon mảnh ghép. Bản này đổi projection lên stateVersion 9 nên cần khởi động lại DSH.

Từ 0.9.1 chế độ **Trạm** (bản đồ trạm lot-map cũ) đã được bỏ; panel chỉ còn **Bản đồ** và **Harness**. Các mục về trạm ở trên là lịch sử. Khi chọn một plugin hoặc một tool, panel chi tiết thay cho danh sách hoạt động, và không còn ô số liệu lượt gọi/đang chạy/lỗi/lần cuối vì các số đó đã có trên map và trong danh sách tool.

### Harness của bạn (0.6.7)

Tab **Harness** giờ mở ở **harness của bạn**: DSH cộng với bộ plugin mà profile của bạn chọn, không phải toàn bộ plugin DSH.

1. **Harness của bạn:** các plugin đang được gọi trong phiên, plugin lỗi, và các thành phần: bundle của bạn (`@local/*`), bundle DSH tùy chọn mà profile đã chọn, agent preset mặc định hoặc đang chạy. Nền DSH (`dsh-base`, `dsh-web-app`) và các preset khác chỉ hiện dạng nút nhỏ.
2. **Thành phần:** danh sách plugin của bundle hay preset đó (plugin được gọi lên đầu), kèm phiên bản, nguồn cài và số mục có sẵn mà bundle thay đổi. Trạng thái là trạng thái *trong thành phần đó*.
3. **Chi tiết plugin:** như trước.

Danh sách bundle đọc từ `pluginManager/listBundles` (chỉ đọc, chỉ khi DSH bật quản lý plugin); nếu không đọc được thì chỉ hiện agent preset. Toàn bộ plugin DSH theo tầng vẫn xem được qua nút "Xem tất cả plugin của DSH".

### Ý nghĩa và độ chính xác của số liệu (0.6.6)

- **Lấy nguyên từ DSH:** Mục Loader; trạng thái từng plugin (đã nạp, đang chờ, lỗi, chưa mount, tắt); lỗi khởi động; danh sách preset và số plugin trong mỗi preset. Tất cả đọc từ `pluginInventory/list` tại thời điểm chụp, có thể trễ tới 15 giây.
- **Tính từ dữ liệu DSH:** Tổng plugin = số module khác nhau trong Loader + số module chỉ có trong preset. Trạng thái của plugin lấy trạng thái "xấu nhất" trên mọi vị trí (lỗi > đang nạp/chờ > đã nạp > chưa mount > tắt).
- **Quy ước của Harness Map (ước lượng):** Tầng là cách nhóm theo tên package, không phải phân loại của DSH. Liên kết tool → plugin dùng bảng tĩnh đối chiếu với mã nguồn DSH 0.2.2-rc.5.
- **Số lượt gọi và số lỗi:** đếm cộng dồn theo từng tool cho cả phiên, kể từ khi projection bắt đầu, không bị giới hạn bởi số dòng còn lưu. Số đang chạy, lần gọi gần nhất và các lượt gọi gần đây lấy từ các dòng còn lưu. Khi một tool có nhiều plugin đang nạp cùng có thể cung cấp, lượt gọi được tính cho từng plugin (có ghi chú).

## Hiểu đúng luồng

`step/start` là bước được agent chấp nhận, gồm model và các tool của nó, không bảo đảm chính xác thời điểm HTTP bắt đầu. Retry chờ và retry gửi lại được tách theo llm/retry và llm/retry-started trong cùng bước. request/context chỉ là metadata đổi route, không được đếm như request mới.

Model → Files là dispatch thực tế; Files → Model là kết quả trả cho bước model. Mũi tên sang request tiếp theo thể hiện thứ tự ghi nhận, không chứng minh một tool đơn lẻ là nguyên nhân của mọi quyết định sau. Các tool song song được ghép kết quả theo ID riêng, không nối bừa tool nọ làm cha tool kia.

Ngữ cảnh không phải mọi hook của DSH: chỉ hiển thị nguồn context cụ thể đã log. Memory phản ánh bằng chứng compaction/checkpoint được nhận diện, không tự khẳng định có một kho nhớ đã cài. Browser/MCP cần tool namespace được nhận diện. Các trạm chưa có bằng chứng giữ trạng thái chưa hoạt động; tool không nhận diện được nằm trong Khác ở danh sách.

## Riêng tư và giới hạn

Host projection rút gọn sự kiện trước khi gửi Client: giữ nhãn thao tác cố định, basename an toàn, model/provider, ID băm, trạng thái, timestamp, bước/lượt và cạnh workflow. **Tên file và tên model vẫn có thể tiết lộ thông tin dự án.** Từ0.4.0 theo yêu cầu người dùng, dòng You có preview prompt thật tối đa600 ký tự, lọc control và che một số mẫu secret phổ biến; không bảo đảm nhận diện mọi bí mật. Không đưa nội dung synthetic/system/developer context lên preview. Nhấn nhãn dòng để mở rộng nội dung và bước/lượt/trạng thái, không dừng live. Từ0.5.0, trường description của shell/agent được dùng làm mô tả công việc có giới hạn và che mẫu bí mật phổ biến, theo yêu cầu người dùng. Dòng đọc file hiện phạm vi dòng được yêu cầu qua offset/limit khi có (không khẳng định số dòng thực trả về), dòng sửa/ghi giữ thao tác+basename; công cụ quản lý plugin/inspect đã biết có nhãn cụ thể. Không tự suy luận mục đích từ tên file, không khẳng định đọc được suy nghĩ nội bộ. Không giữ đường dẫn đầy đủ, raw command, nội dung kết quả hay lỗi. Preview prompt và tên file là dữ liệu riêng tư trong phiên, không có network riêng của plugin. Log gốc DSH vẫn tuân theo chính sách của DSH.

Giữ tối đa 60 dòng kết thúc, 128 đang chạy và 120 cạnh; đếm dòng bị lược bỏ. ID băm có rủi ro va chạm lý thuyết. Số lượt gọi không phải số tác vụ nền hoàn thành. Khi mở lại/hydrate/đổi phiên, không phát lịch sử thành luồng live; reconnect gần thời điểm thực có thể không phân biệt được với live.

Chuyển động tự bật khi map hiển thị; không có nút Motion. Vẫn tôn trọng tùy chọn reduced-motion của hệ thống. Animation tạm dừng khi tab/document ẩn; timer chỉ cập nhật thời gian hiển thị khi đang có hoạt động, không polling runtime. Không có điều khiển thực thi tool, sửa cuộc trò chuyện hay nới quyền.

## Phát triển và xác minh

Dành cho DSH 0.2.2-rc.5; cần kiểm tra lại API khi nâng DSH. Chạy `npm install --ignore-scripts` nếu dùng thư mục local chưa có dependency zod, rồi `npm run check`. Không có install script.

Chỉ thay đổi file trong bundle và progress.md của workspace. Plugin đăng ký Host projection và Client tab native. Sau cập nhật đã cài, **khởi động lại DSH** để nạp generation mới; không hứa HMR nếu watcher build không chạy. Kiểm thử tự động không thay thế kiểm tra trên GUI thật.
