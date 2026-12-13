import SwiftUI

struct ContentView: View {
    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                Image(systemName: "cloud.sun.fill")
                    .font(.system(size: 75))
                    .foregroundStyle(.blue)

                Text("Clima G")
                    .font(.largeTitle.bold())

                Text("Tu clima, en todas partes.")
                    .foregroundStyle(.secondary)

                Text("Preparando conexión con Open-Meteo...")
                    .font(.footnote)
            }
            .padding()
            .navigationTitle("Inicio")
        }
    }
}
