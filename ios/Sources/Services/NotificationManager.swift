import Foundation
import UserNotifications

enum NotificationManager {

    static func requestPermission() async throws -> Bool {
        try await UNUserNotificationCenter.current()
            .requestAuthorization(options: [.alert, .sound, .badge])
    }

    static func schedule(
        title: String,
        body: String,
        identifier: String
    ) async throws {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default

        let trigger = UNTimeIntervalNotificationTrigger(
            timeInterval: 5,
            repeats: false
        )

        let request = UNNotificationRequest(
            identifier: identifier,
            content: content,
            trigger: trigger
        )

        try await UNUserNotificationCenter.current().add(request)
    }

    static func scheduleWeatherAlerts(
        weather: CurrentWeather
    ) async throws {

        let settings = await UNUserNotificationCenter.current()
            .notificationSettings()

        guard settings.authorizationStatus == .authorized ||
              settings.authorizationStatus == .provisional else {
            return
        }

        if weather.temperature2m >= 35 {
            try await schedule(
                title: "Alerta de calor",
                body: "La temperatura actual es de \(Int(weather.temperature2m)) °C.",
                identifier: "climag-heat"
            )
        }

        if weather.temperature2m <= 0 {
            try await schedule(
                title: "Alerta de frío",
                body: "La temperatura actual es de \(Int(weather.temperature2m)) °C.",
                identifier: "climag-cold"
            )
        }

        if weather.windSpeed10m >= 50 {
            try await schedule(
                title: "Alerta de viento",
                body: "Se registran vientos de \(Int(weather.windSpeed10m)) km/h.",
                identifier: "climag-wind"
            )
        }

        if [95, 96, 99].contains(weather.weatherCode) {
            try await schedule(
                title: "Alerta de tormenta",
                body: "Clima G detectó condiciones de tormenta.",
                identifier: "climag-storm"
            )
        }
    }
}
