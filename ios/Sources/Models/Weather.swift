import Foundation

struct WeatherResponse: Decodable {
    let current: CurrentWeather
    let daily: DailyWeather
}

struct CurrentWeather: Decodable {
    let temperature2m: Double
    let relativeHumidity2m: Int
    let apparentTemperature: Double
    let windSpeed10m: Double
    let windDirection10m: Int
    let surfacePressure: Double
    let weatherCode: Int
}

struct DailyWeather: Decodable {
    let temperature2mMax: [Double]
    let temperature2mMin: [Double]
    let uvIndexMax: [Double]
}
