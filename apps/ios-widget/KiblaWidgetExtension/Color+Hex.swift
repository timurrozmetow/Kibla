import SwiftUI

extension Color {
    /// Создаёт Color из hex-строки вида "#53a7ff", "53a7ff",
    /// "#fff" или "#aarrggbb". Возвращает nil при некорректном вводе.
    init?(hex: String?) {
        guard let raw = hex?.trimmingCharacters(in: .whitespacesAndNewlines),
              !raw.isEmpty else { return nil }

        var hexString = raw
        if hexString.hasPrefix("#") {
            hexString.removeFirst()
        }

        // Поддержка короткой формы #RGB -> #RRGGBB
        if hexString.count == 3 {
            hexString = hexString.map { "\($0)\($0)" }.joined()
        }

        guard let value = UInt64(hexString, radix: 16) else { return nil }

        let r, g, b, a: Double
        switch hexString.count {
        case 6: // RRGGBB
            r = Double((value & 0xFF0000) >> 16) / 255
            g = Double((value & 0x00FF00) >> 8) / 255
            b = Double(value & 0x0000FF) / 255
            a = 1
        case 8: // AARRGGBB
            a = Double((value & 0xFF000000) >> 24) / 255
            r = Double((value & 0x00FF0000) >> 16) / 255
            g = Double((value & 0x0000FF00) >> 8) / 255
            b = Double(value & 0x000000FF) / 255
        default:
            return nil
        }

        self.init(.sRGB, red: r, green: g, blue: b, opacity: a)
    }

    /// Удобный нефейлящийся вариант с цветом по умолчанию.
    static func from(hex: String?, fallback: Color = .accentColor) -> Color {
        Color(hex: hex) ?? fallback
    }
}
