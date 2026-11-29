# Harness Map 0.3 — port renderer lot-map gốc

Plugin hiển thị workflow trực tiếp trong panel DeepSeek Harness, lấy cảm hứng lot-map. Không sửa frontend/lõi DSH, không có HTML/iframe/server riêng. Mở bằng **Mở Harness Map** dưới khung nhập hoặc panel bên phải → dấu cộng → Harness Map.

## Giao diện

- Mười trạm tròn có icon: You, Model, Memory, Files, Shell, Network, Browser, Agents, Skills, Ngữ cảnh.
- Xanh dương: đang chạy; xanh lá: hoàn tất; đỏ: lỗi; vàng: hủy; xám: chưa ghi nhận/chưa xác nhận. Có chữ/ký hiệu đi kèm, không chỉ dựa vào màu.
- Vòng trung tâm dùng contextPressure gốc DSH: projectedTokens (fallback pressureTokens) chia contextWindow, ghi **ước lượng context đã dùng**, không phải % hoàn thành công việc. Nếu không có dữ liệu thì hiện dấu gạch; xử lý đang chạy có vòng chuyển động riêng. Dữ liệu context/route có thể tạm lệch khi chuyển model.
- Đường có hướng và particle thể hiện dispatch tool, trả kết quả, request tiếp theo và retry thực tế. Chỉ quan sát sự kiện đã commit; không đoán những gì chưa được log.
- Dòng hiện tại cho biết model/tool, tên file rút gọn, bước/lượt, trạng thái và thời gian. Tên file nhạy cảm bị che; lệnh shell, prompt và nội dung file không hiển thị.
- Luôn theo dõi live: không thanh trượt, không Inspecting history và không bấm dòng để đóng băng bản đồ. Hoạt động mới nhất ở trên, lượt đang chạy hiện nhãn running; phía dưới là danh sách16 dòng monospace theo feed lot-map gốc: ký hiệu, trạm, tên thao tác/file và thời gian căn phải; lượt thành công liên tiếp cùng trạm được gộp +N. Dòng chạy hiện running, lỗi đỏ, lượt đã xong mờ nhẹ; hoạt động chạy lâu không bị đẩy mất (tối đa nửa số dòng giữ chỗ, quá nhiều lượt được gộp). Mỗi trạm tròn là nút lọc feed (hỗ trợ chuột, Enter/Space): bấm một lần để lọc trạm, bấm lại hoặc Tất cả để bỏ lọc. Viền trạm chỉ rõ bộ lọc đang chọn, đổi phiên tự bỏ lọc. Map/current summary vẫn live toàn bộ, chỉ danh sách được lọc trước khi gộp dòng. Log có màu đang chạy/hoàn tất/lỗi/hủy/chưa rõ rõ ràng. Không có thao tác bấm khiến bản đồ dừng live. Renderer dùng mã lot-map gốc: pulse đuôi 800ms lúc bắt đầu, ripple 450ms khi tới trạm và pulse ngược khi nhận kết quả; bản0.3.1 thêm vệt sáng chờ lặp2,6s, chỉ ở trạm có hoạt động running (không sinh thêm sự kiện/bộ đếm). Nhánh đang chạy giữ sáng, đường vừa xong giữ3s rồi mờ2s; lỗi vẫn giữ badge theo lịch sử còn lưu. SVG được cập nhật từng phần để hạn chế reset animation; màu chuyển300ms và dòng mới xuất hiện350ms. Khi đang chạy, trạm có halo/vòng lan 1,4s, đồng hồ quanh nút và lõi thở nhanh 1,6s. Các nhịp này do SVG thực thi, không phụ thuộc timer đếm thời gian của danh sách.
- Bỏ toàn bộ dải Most recently loaded skill. Skills chỉ còn là một trạm hoạt động trên bản đồ.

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
