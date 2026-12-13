import SwiftUI
import UserNotifications

struct ContentView: View {
    @State private var weather: WeatherResponse?
    @State private var errorMessage: String?
    @State private var notificationMessage = ""
    @State private var loading = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    Image(systemName: "cloud.sun.fill")
                        .font(.system(size: 65))
                        .foregroundStyle(.blue)

                    Text("Clima G")
                        .font(.largeTitle.bold())

                    Text("Córdoba, Argentina")
                        .foregroundStyle(.secondary)

                    if loading {
                        ProgressView("Consultando Open-Meteo...")
                    }

                    if let weather {
                        VStack(spacing: 12) {
                            Text("\(Int(weather.current.temperature2m)) °C")
                                .font(.system(size: 58, weight: .bold))

                            Text("Sensación térmica: \(Int(weather.current.apparentTemperature)) °C")
                            Text("Humedad: \(weather.current.relativeHumidity2m)%")
                            Text("Viento: \(Int(weather.current.windSpeed10m)) km/h")
                            Text("Presión: \(Int(weather.current.surfacePressure)) hPa")

                            if let max = weather.daily.temperature2mMax.first,
                               let min = weather.daily.temperature2mMin.first {
                                Divider()
                                Text("Máxima: \(Int(max)) °C")
                                Text("Mínima: \(Int(min)) °C")
                            }

                            if let uv = weather.daily.uvIndexMax.first {
                                Text("Índice UV máximo: \(Int(uv))")
                            }
                        }
                        .padding()
                        .frame(maxWidth: .infinity)
                        .background(.thinMaterial)
                        .clipShape(RoundedRectangle(cornerRadius: 20))
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                    }

                    Button {
                        Task { await loadWeather() }
                    } label: {
                        Label("Actualizar clima", systemImage: "arrow.clockwise")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)

                    Button {
                        Task { await activateNotifications() }
                    } label: {
                        Label("Activar notificaciones", systemImage: "bell.badge")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)

                    Button {
                        Task { await testNotification() }
                    } label: {
                        Label("Probar notificación", systemImage: "bell")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)

                    if !notificationMessage.isEmpty {
                        Text(notificationMessage)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
                .padding()
            }
            .navigationTitle("Inicio")
            .task {
                await loadWeather()
            }
        }
    }

    private func loadWeather() async {
        loading = true
        errorMessage = nil

        defer { loading = false }

        do {
            let result = try await WeatherService.fetchWeather()
            weather = result
            try await NotificationManager.scheduleWeatherAlerts(
                weather: result.current
            )
        } catch {
            errorMessage = "No se pudo obtener el clima: \(error.localizedDescription)"
        }
    }

    private func activateNotifications() async {
        do {
            let granted = try await NotificationManager.requestPermission()
            notificationMessage = granted
                ? "Notificaciones activadas."
                : "No se concedió permiso para notificaciones."

            if granted, let weather {
                try await NotificationManager.scheduleWeatherAlerts(
                    weather: weather.current
                )
            }
        } catch {
            notificationMessage = "Error de notificaciones: \(error.localizedDescription)"
        }
    }

    private func testNotification() async {
        do {
            let settings = await UNUserNotificationCenter.current()
                .notificationSettings()

            guard settings.authorizationStatus == .authorized ||
                  settings.authorizationStatus == .provisional else {
                notificationMessage = "Primero activá las notificaciones."
                return
            }

            try await NotificationManager.schedule(
                title: "Clima G",
                body: "¡Las notificaciones nativas funcionan!",
                identifier: "climag-test"
            )

            notificationMessage = "Notificación de prueba programada."
        } catch {
            notificationMessage = "Error: \(error.localizedDescription)"
        }
    }
}
