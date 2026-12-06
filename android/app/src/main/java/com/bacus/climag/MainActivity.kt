
package com.bacus.climag

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.core.app.ActivityCompat
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.clickable
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.google.android.gms.location.LocationServices
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import java.util.Locale
import kotlin.math.abs

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ClimaGApp()
        }
    }
}

// COLORES DE LA WEB CLIMA G
private val AzulOscuro = Color(0xFF0F1730)
private val AzulPrincipal = Color(0xFF1C2A4F)
private val AzulSecundario = Color(0xFF33507F)
private val AzulClaro = Color(0xFF7095C4)
private val AzulCielo = Color(0xFF0284C7)
private val AzulCieloClaro = Color(0xFF38BDF8)

private val FondoClaro = Color(0xFFEEF2F8)
private val FondoOscuro = Color(0xFF0B1120)
private val TarjetaOscura = Color(0xFF151F38)

private val TextoClaro = Color(0xFF12203A)
private val TextoOscuro = Color(0xFFF8FAFC)
private val TextoSecundarioClaro = Color(0xFF334155)
private val TextoSecundarioOscuro = Color(0xFFCBD5E1)

private val VerdeAlerta = Color(0xFF15803D)
private val AmarilloAlerta = Color(0xFFCA8A04)
private val NaranjaAlerta = Color(0xFFC2410C)
private val RojoAlerta = Color(0xFFB91C1C)

private enum class ClimaTab {
    HOY, SEMANA, AIRE, MAPA
}

@Composable
fun ClimaGApp() {
    val activity = androidx.compose.ui.platform.LocalContext.current as? ComponentActivity
    var tab by remember { mutableStateOf(ClimaTab.HOY) }
    var pantallaCiudades by remember { mutableStateOf(false) }
    var pantallaAjustes by remember { mutableStateOf(false) }
    val preferences = remember {
        activity?.getSharedPreferences("climag_prefs", Context.MODE_PRIVATE)
    }
    var temaOscuro by remember {
        mutableStateOf(preferences?.getBoolean("tema_oscuro", false) ?: false)
    }
    var unidadFahrenheit by remember {
        mutableStateOf(preferences?.getBoolean("unidad_fahrenheit", false) ?: false)
    }

    var ciudad by remember { mutableStateOf("Detectando ubicación...") }
    var busqueda by remember { mutableStateOf("") }
    var latitud by remember { mutableStateOf(-31.4201) }
    var longitud by remember { mutableStateOf(-64.1888) }
    var weather by remember { mutableStateOf<WeatherData?>(null) }
    var airQuality by remember { mutableStateOf<AirQualityData?>(null) }
    var earthquakes by remember { mutableStateOf<List<Earthquake>>(emptyList()) }
    var disasterAlerts by remember { mutableStateOf<List<DisasterAlert>>(emptyList()) }
    var cityResults by remember { mutableStateOf<List<CityResult>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    fun saveAndLoad(
        latitude: Double,
        longitude: Double,
        placeName: String?
    ) {
        latitud = latitude
        longitud = longitude
        loading = true
        errorMessage = null
        scope.launch {
            try {
                val forecastResult = async { WeatherRepository.getForecast(latitude, longitude) }
                val airResult = async { WeatherRepository.getAirQuality(latitude, longitude) }
                val placeResult = async {
                    placeName ?: WeatherRepository.reverseGeocode(latitude, longitude)
                }
                val earthquakeResult = async { WeatherRepository.getEarthquakes() }
                val disasterResult = async { WeatherRepository.getDisasterAlerts() }

                weather = forecastResult.await()
                airQuality = airResult.await()
                ciudad = placeResult.await()
                earthquakes = earthquakeResult.await()
                disasterAlerts = disasterResult.await()
                preferences?.edit()?.apply {
                    putFloat("latitud", latitude.toFloat())
                    putFloat("longitud", longitude.toFloat())
                    putString("ciudad", ciudad)
                    apply()
                }
            } catch (exception: Exception) {
                errorMessage = exception.message ?: "No se pudo actualizar el clima"
            } finally {
                loading = false
            }
        }
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { granted ->
        val hasLocation = granted[Manifest.permission.ACCESS_COARSE_LOCATION] == true ||
            granted[Manifest.permission.ACCESS_FINE_LOCATION] == true
        if (hasLocation && activity != null) {
            val fused = LocationServices.getFusedLocationProviderClient(activity)
            if (ActivityCompat.checkSelfPermission(
                    activity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED ||
                ActivityCompat.checkSelfPermission(
                    activity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
            ) {
                fused.lastLocation.addOnSuccessListener { location ->
                    if (location != null) {
                        saveAndLoad(location.latitude, location.longitude, null)
                    } else {
                        saveAndLoad(-31.4201, -64.1888, "Córdoba (Predeterminado)")
                    }
                }.addOnFailureListener {
                    saveAndLoad(-31.4201, -64.1888, "Córdoba (Predeterminado)")
                }
            }
        } else {
            saveAndLoad(-31.4201, -64.1888, "Córdoba (Predeterminado)")
        }
    }

    LaunchedEffect(Unit) {
        val savedLat = preferences?.getFloat("latitud", Float.NaN) ?: Float.NaN
        val savedLon = preferences?.getFloat("longitud", Float.NaN) ?: Float.NaN
        val savedCity = preferences?.getString("ciudad", null)
        if (!savedLat.isNaN() && !savedLon.isNaN()) {
            latitud = savedLat.toDouble()
            longitud = savedLon.toDouble()
            ciudad = savedCity ?: "Última ubicación"
        }

        val hasLocation = activity != null && (
            ActivityCompat.checkSelfPermission(
                activity,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED ||
                ActivityCompat.checkSelfPermission(
                    activity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
            )

        if (hasLocation) {
            val fused = LocationServices.getFusedLocationProviderClient(activity!!)
            fused.lastLocation.addOnSuccessListener { location ->
                if (location != null) {
                    saveAndLoad(location.latitude, location.longitude, null)
                } else {
                    saveAndLoad(latitud, longitud, savedCity)
                }
            }.addOnFailureListener {
                saveAndLoad(latitud, longitud, savedCity)
            }
        } else if (activity != null) {
            locationPermissionLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                )
            )
        } else {
            saveAndLoad(latitud, longitud, savedCity)
        }
    }

    val fondo = if (temaOscuro) FondoOscuro else FondoClaro
    val tarjeta = if (temaOscuro) TarjetaOscura else Color.White
    val texto = if (temaOscuro) TextoOscuro else TextoClaro
    val secundario = if (temaOscuro) TextoSecundarioOscuro else TextoSecundarioClaro

    MaterialTheme(
        colorScheme = if (temaOscuro) {
            darkColorScheme(
                primary = AzulClaro,
                background = FondoOscuro,
                surface = TarjetaOscura,
                onSurface = TextoOscuro
            )
        } else {
            lightColorScheme(
                primary = AzulPrincipal,
                background = FondoClaro,
                surface = Color.White,
                onSurface = TextoClaro
            )
        }
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(fondo)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 12.dp, vertical = 12.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(tarjeta)
            ) {
                if (pantallaCiudades) {
                    CiudadesScreen(
                        ciudad = ciudad,
                        busqueda = busqueda,
                        onBusqueda = { busqueda = it },
                        onCerrar = { pantallaCiudades = false },
                        resultados = cityResults,
                        loading = loading,
                        onBuscar = { query ->
                            scope.launch {
                                cityResults = try {
                                    WeatherRepository.searchCities(query)
                                } catch (_: Exception) {
                                    emptyList()
                                }
                            }
                        },
                        onSeleccionar = { result ->
                            ciudad = result.name
                            latitud = result.latitude
                            longitud = result.longitude
                            pantallaCiudades = false
                            tab = ClimaTab.HOY
                            saveAndLoad(result.latitude, result.longitude, result.name)
                        },
                        fondo = fondo,
                        texto = texto,
                        secundario = secundario
                    )
                } else if (pantallaAjustes) {
                    AjustesScreen(
                        temaOscuro = temaOscuro,
                        unidadFahrenheit = unidadFahrenheit,
                        onTema = {
                            temaOscuro = it
                            preferences?.edit()?.putBoolean("tema_oscuro", it)?.apply()
                        },
                        onUnidad = {
                            unidadFahrenheit = it
                            preferences?.edit()?.putBoolean("unidad_fahrenheit", it)?.apply()
                        },
                        onCerrar = { pantallaAjustes = false },
                        tarjeta = tarjeta,
                        texto = texto,
                        secundario = secundario
                    )
                } else {
                    ClimaGHeader(
                        ciudad = ciudad,
                        tab = tab,
                        onTab = { tab = it },
                        onCiudades = { pantallaCiudades = true },
                        onAjustes = { pantallaAjustes = true },
                        unidad = if (unidadFahrenheit) "°F" else "°C",
                        weather = weather,
                        loading = loading,
                        onActualizar = { saveAndLoad(latitud, longitud, ciudad) }
                    )

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        when (tab) {
                            ClimaTab.HOY -> HoyScreen(
                                fondo = fondo,
                                tarjeta = tarjeta,
                                texto = texto,
                                secundario = secundario,
                                unidad = if (unidadFahrenheit) "°F" else "°C",
                                fahrenheit = unidadFahrenheit,
                                weather = weather,
                                loading = loading,
                                alerts = disasterAlerts,
                                earthquakes = earthquakes,
                                onActualizar = { saveAndLoad(latitud, longitud, ciudad) }
                            )

                            ClimaTab.SEMANA -> SemanaScreen(
                                fondo = fondo,
                                tarjeta = tarjeta,
                                texto = texto,
                                secundario = secundario,
                                unidad = if (unidadFahrenheit) "°F" else "°C",
                                fahrenheit = unidadFahrenheit,
                                weather = weather
                            )

                            ClimaTab.AIRE -> AireScreen(
                                fondo = fondo,
                                tarjeta = tarjeta,
                                texto = texto,
                                secundario = secundario,
                                airQuality = airQuality,
                                loading = loading
                            )

                            ClimaTab.MAPA -> MapaScreen(
                                fondo = fondo,
                                tarjeta = tarjeta,
                                texto = texto,
                                secundario = secundario,
                                latitude = latitud,
                                longitude = longitud,
                                earthquakes = earthquakes,
                                weather = weather
                            )
                        }

                        Text(
                            "Clima G • GitHub Pages • Bacus",
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(18.dp),
                            color = secundario,
                            fontSize = 11.sp,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ClimaGHeader(
    ciudad: String,
    tab: ClimaTab,
    onTab: (ClimaTab) -> Unit,
    onCiudades: () -> Unit,
    onAjustes: () -> Unit,
    unidad: String,
    weather: WeatherData?,
    loading: Boolean,
    onActualizar: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(
                Brush.linearGradient(
                    colors = listOf(AzulCielo, AzulCieloClaro)
                )
            )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            HeaderIcon("📋", onCiudades)
            Text(
                "Clima G",
                color = Color.White,
                fontSize = 23.sp,
                fontWeight = FontWeight.Bold
            )
            HeaderIcon("•••", onAjustes)
        }

        Text(
            ciudad,
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 8.dp),
            color = Color.White,
            fontSize = 17.sp,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.Center
        )

        Text(
            "BACUS WEATHER",
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 3.dp),
            color = Color.White.copy(alpha = 0.8f),
            fontSize = 10.sp,
            letterSpacing = 2.sp,
            textAlign = TextAlign.Center
        )

        Spacer(Modifier.height(12.dp))

        Text(
            weatherIcon(weather?.weatherCode),
            modifier = Modifier.fillMaxWidth(),
            fontSize = 48.sp,
            textAlign = TextAlign.Center
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.Top
        ) {
            Text(
                if (weather?.temperature != null) {
                    displayTemperature(weather.temperature, unidad == "°F")
                } else "--",
                color = Color.White,
                fontSize = 66.sp,
                fontWeight = FontWeight.Bold
            )
            Text(
                unidad,
                color = Color.White,
                fontSize = 25.sp,
                modifier = Modifier.padding(top = 9.dp)
            )
        }

        Text(
            when {
                loading -> "Cargando datos del clima"
                weather != null -> "Datos actualizados"
                else -> "Sin datos disponibles"
            },
            modifier = Modifier.fillMaxWidth(),
            color = Color.White,
            fontSize = 14.sp,
            textAlign = TextAlign.Center
        )

        BacoCard()

        WeatherWindow()

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 16.dp)
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            HeaderTab("Hoy", ClimaTab.HOY, tab, onTab)
            HeaderTab("Semana", ClimaTab.SEMANA, tab, onTab)
            HeaderTab("Aire", ClimaTab.AIRE, tab, onTab)
            HeaderTab("Mapa", ClimaTab.MAPA, tab, onTab)
        }
    }
}

@Composable
private fun HeaderIcon(
    symbol: String,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .size(38.dp)
            .clip(CircleShape)
            .background(Color.White.copy(alpha = 0.23f))
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Text(
            symbol,
            color = Color.White,
            fontSize = 17.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
private fun HeaderTab(
    title: String,
    value: ClimaTab,
    selected: ClimaTab,
    onClick: (ClimaTab) -> Unit
) {
    Column(
        modifier = Modifier
            .clickable { onClick(value) }
            .padding(horizontal = 18.dp, vertical = 11.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            title,
            color = if (selected == value) Color.White
            else Color.White.copy(alpha = 0.7f),
            fontWeight = FontWeight.Bold,
            fontSize = 13.sp
        )

        Spacer(Modifier.height(7.dp))

        Box(
            modifier = Modifier
                .width(28.dp)
                .height(2.dp)
                .background(
                    if (selected == value) Color(0xFFFBBF24)
                    else Color.Transparent
                )
        )
    }
}

@Composable
private fun BacoCard() {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 12.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(Color.White.copy(alpha = 0.16f))
            .padding(13.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text("🐢", fontSize = 34.sp)

        Spacer(Modifier.width(12.dp))

        Column {
            Text(
                "DECRETO IMPERIAL DE BACO",
                color = Color(0xFFFEF08A),
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.sp
            )
            Text(
                "Analizando condiciones meteorológicas...",
                color = Color.White,
                fontSize = 12.sp
            )
        }
    }
}

@Composable
private fun WeatherWindow() {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(Color(0x40000000))
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("☁️", fontSize = 27.sp)
        Text(
            "Cargando entorno...",
            color = Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp
        )
        Text(
            "Simulación atmosférica",
            color = Color.White.copy(alpha = 0.85f),
            fontSize = 11.sp
        )
    }
}

@Composable
private fun HoyScreen(
    fondo: Color,
    tarjeta: Color,
    texto: Color,
    secundario: Color,
    unidad: String,
    fahrenheit: Boolean,
    weather: WeatherData?,
    loading: Boolean,
    alerts: List<DisasterAlert>,
    earthquakes: List<Earthquake>,
    onActualizar: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        SectionTitle("Estado del clima", texto)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(fondo)
                .padding(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(
                        "Estado del clima",
                        color = secundario,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        "Temperatura por hora",
                        color = secundario,
                        fontSize = 10.sp
                    )
                }
                Text("☁️  💧  🌬️", fontSize = 17.sp)
            }

            Spacer(Modifier.height(15.dp))

            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(19.dp)
            ) {
                val times = weather?.hourlyTimes.orEmpty()
                val temperatures = weather?.hourlyTemperatures.orEmpty()
                val codes = weather?.hourlyCodes.orEmpty()
                if (times.isEmpty()) {
                    listOf("Ahora", "09:00", "12:00", "15:00", "18:00", "21:00")
                        .forEach { HourItem(it, unidad, secundario, texto) }
                } else {
                    times.take(24).forEachIndexed { index, time ->
                        HourItem(
                            time.takeLast(5),
                            unidad,
                            secundario,
                            texto,
                            if (temperatures.getOrNull(index) != null)
                                displayTemperature(temperatures[index]!!, fahrenheit)
                            else "--",
                            weatherIcon(codes.getOrNull(index))
                        )
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(fondo)
                .padding(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    "ASTRONOMÍA",
                    color = secundario,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "Fase lunar: ${moonPhaseName(weather?.moonPhase?.firstOrNull())}",
                    color = secundario,
                    fontSize = 11.sp
                )
            }

            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(moonEmoji(weather?.moonPhase?.firstOrNull()), fontSize = 38.sp)
                Spacer(Modifier.width(15.dp))
                Column {
                    Text("Iluminación aprox.", color = secundario, fontSize = 11.sp)
                    Text(
                        "${moonIllumination(weather?.moonPhase?.firstOrNull())} %",
                        color = texto,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                MiniStat("🌙 Salida Luna", formatTime(weather?.moonrise?.firstOrNull()), fondo, tarjeta, texto, secundario)
                MiniStat("🌘 Puesta Luna", formatTime(weather?.moonset?.firstOrNull()), fondo, tarjeta, texto, secundario)
            }

            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                MiniStat("☀️ Salida Sol", formatTime(weather?.sunrise?.firstOrNull()), fondo, tarjeta, texto, secundario)
                MiniStat("🌅 Puesta Sol", formatTime(weather?.sunset?.firstOrNull()), fondo, tarjeta, texto, secundario)
            }
        }

        SectionTitle("Condiciones actuales", texto)

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MiniStat(
                    "Sensación",
                    weather?.feelsLike?.let { "${displayTemperature(it, fahrenheit)}$unidad" } ?: "--$unidad",
                    fondo,
                    tarjeta,
                    texto,
                    secundario
                )
                MiniStat("Humedad", weather?.humidity?.let { "$it %" } ?: "-- %", fondo, tarjeta, texto, secundario)
                MiniStat("Viento", weather?.windSpeed?.let { "${it.toInt()} km/h" } ?: "-- km/h", fondo, tarjeta, texto, secundario)
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MiniStat(
                    "Máx / Mín",
                    "${weather?.dailyMax?.firstOrNull()?.let { displayTemperature(it, fahrenheit) } ?: "--"}° / " +
                        "${weather?.dailyMin?.firstOrNull()?.let { displayTemperature(it, fahrenheit) } ?: "--"}°",
                    fondo,
                    tarjeta,
                    texto,
                    secundario
                )
                MiniStat(
                    "Precipitación",
                    weather?.dailyRain?.firstOrNull()?.let { "$it mm" } ?: "-- mm",
                    fondo,
                    tarjeta,
                    texto,
                    secundario
                )
                MiniStat(
                    "Presión",
                    weather?.pressure?.let { "${it.toInt()} hPa" } ?: "-- hPa",
                    fondo,
                    tarjeta,
                    texto,
                    secundario
                )
            }

            MiniStat(
                "Índice UV",
                weather?.dailyUv?.firstOrNull()?.let { String.format(Locale.US, "%.1f", it) } ?: "--",
                fondo,
                tarjeta,
                texto,
                secundario
            )
        }

        AlertCard(texto, weather, alerts, earthquakes)

        Button(
            onClick = onActualizar,
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = AzulPrincipal
            )
        ) {
            Text("Actualizar clima", color = Color.White)
        }
    }
}

@Composable
private fun HourItem(
    hour: String,
    unidad: String,
    secundario: Color,
    texto: Color,
    temperature: String = "--",
    icon: String = "☀️"
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(hour, color = secundario, fontSize = 11.sp)
        Spacer(Modifier.height(7.dp))
        Text(icon, fontSize = 20.sp)
        Text(
            if (temperature == "--") "--$unidad" else "$temperature$unidad",
            color = texto,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
private fun MiniStat(
    label: String,
    value: String,
    fondo: Color,
    tarjeta: Color,
    texto: Color,
    secundario: Color
) {
    Column(
        modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(12.dp))
            .background(tarjeta)
            .padding(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            label,
            color = secundario,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(5.dp))
        Text(
            value,
            color = texto,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun AlertCard(
    texto: Color,
    weather: WeatherData?,
    alerts: List<DisasterAlert>,
    earthquakes: List<Earthquake>
) {
    val nearAlert = alerts.firstOrNull()
    val nearEarthquake = earthquakes.firstOrNull()
    val precip = weather?.dailyRain?.firstOrNull() ?: 0.0
    val wind = weather?.windSpeed ?: 0.0
    val code = weather?.weatherCode ?: 0
    val (color, message) = weatherAlert(code, wind, precip, nearAlert, nearEarthquake)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(color)
            .padding(15.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            "ALERTA METEOROLÓGICA",
            color = Color.White.copy(alpha = 0.9f),
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
        )
        Text(
            "🟢 Verde: No te preocupes",
            color = Color.White,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
private fun SemanaScreen(
    fondo: Color,
    tarjeta: Color,
    texto: Color,
    secundario: Color,
    unidad: String
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SectionTitle("Pronóstico semanal", texto)

        val dias = listOf(
            "Hoy", "Mañana", "Miércoles", "Jueves",
            "Viernes", "Sábado", "Domingo"
        )

        dias.forEachIndexed { index, dia ->
            var expandido by remember { mutableStateOf(false) }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(13.dp))
                    .background(fondo)
                    .clickable { expandido = !expandido }
                    .padding(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        dia,
                        modifier = Modifier.weight(1f),
                        color = texto,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )
                    Text("☀️", fontSize = 21.sp)
                    Spacer(Modifier.width(12.dp))
                    Text("-- mm", color = secundario, fontSize = 11.sp)
                    Spacer(Modifier.width(10.dp))
                    Text(
                        "--° / --°",
                        color = texto,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold
                    )
                }

                if (expandido) {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        "Pronóstico por horas",
                        color = secundario,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(18.dp)
                    ) {
                        listOf("06:00", "09:00", "12:00", "15:00", "18:00", "21:00")
                            .forEach { HourItem(it, unidad, secundario, texto) }
                    }
                }
            }
        }
    }
}

@Composable
private fun AireScreen(
    fondo: Color,
    tarjeta: Color,
    texto: Color,
    secundario: Color
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        SectionTitle("Calidad del aire", texto)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(VerdeAlerta)
                .padding(22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                "ÍNDICE DE CALIDAD DEL AIRE",
                color = Color.White,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
            )
            Text(
                "--",
                color = Color.White,
                fontSize = 42.sp,
                fontWeight = FontWeight.Bold
            )
            Text(
                "Esperando datos de calidad del aire",
                color = Color.White,
                fontSize = 12.sp
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            MiniStat("PM2.5", "-- µg/m³", fondo, tarjeta, texto, secundario)
            MiniStat("PM10", "-- µg/m³", fondo, tarjeta, texto, secundario)
            MiniStat("CO", "-- µg/m³", fondo, tarjeta, texto, secundario)
        }

        MiniStat(
            "Polen / Alérgenos",
            "Bajo / Moderado",
            fondo,
            tarjeta,
            texto,
            secundario
        )
    }
}

@Composable
private fun MapaScreen(
    fondo: Color,
    tarjeta: Color,
    texto: Color,
    secundario: Color
) {
    var capa by remember { mutableStateOf("Precipitación") }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        Text(
            "🌍 Mapa meteorológico",
            color = texto,
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold
        )

        Text(
            "Explorá el mundo, compará las condiciones y consultá el pronóstico.",
            color = secundario,
            fontSize = 12.sp
        )

        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(7.dp)
        ) {
            listOf(
                "🌧️ Precipitación",
                "🌡️ Temperatura",
                "🌬️ Viento",
                "🌫️ Calidad del aire",
                "🌎 Sismos"
            ).forEach { item ->
                FilterChip(
                    selected = capa == item.substringAfter(" "),
                    onClick = { capa = item.substringAfter(" ") },
                    label = { Text(item, fontSize = 11.sp) }
                )
            }
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(390.dp)
                .clip(RoundedCornerShape(20.dp))
                .background(fondo),
            contentAlignment = Alignment.Center
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("🌍", fontSize = 54.sp)
                Spacer(Modifier.height(10.dp))
                Text(
                    "Mapa de Clima G",
                    color = texto,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp
                )
                Text(
                    "Integración del mapa pendiente",
                    color = secundario,
                    fontSize = 12.sp
                )
            }
        }

        Text(
            "Capa seleccionada: $capa",
            color = secundario,
            fontSize = 11.sp
        )

        Text(
            "El mapa Android todavía debe conectarse al sistema de mapas de Clima G. No se incorpora un proveedor meteorológico nuevo.",
            color = secundario,
            fontSize = 11.sp
        )
    }
}

@Composable
private fun CiudadesScreen(
    ciudad: String,
    busqueda: String,
    onBusqueda: (String) -> Unit,
    onCerrar: () -> Unit,
    onSeleccionar: (String) -> Unit,
    fondo: Color,
    texto: Color,
    secundario: Color
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AzulOscuro)
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                "Clima",
                color = Color.White,
                fontSize = 26.sp,
                fontWeight = FontWeight.Bold
            )
            TextButton(onClick = onCerrar) {
                Text("✕", color = Color.White, fontSize = 22.sp)
            }
        }

        Text(
            "Ubicaciones",
            color = Color.White.copy(alpha = 0.7f),
            fontSize = 12.sp
        )

        Spacer(Modifier.height(16.dp))

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(15.dp))
                .background(
                    Brush.linearGradient(
                        listOf(AzulCielo, AzulPrincipal)
                    )
                )
                .clickable { onSeleccionar(ciudad) }
                .padding(16.dp)
        ) {
            Text("📍 Mi ubicación", color = Color.White, fontWeight = FontWeight.Bold)
            Text(ciudad, color = Color.White.copy(alpha = 0.85f), fontSize = 12.sp)
            Text("--°", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
        }

        Spacer(Modifier.height(14.dp))

        OutlinedTextField(
            value = busqueda,
            onValueChange = onBusqueda,
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Buscar ciudad o aeropuerto") },
            singleLine = true,
            shape = RoundedCornerShape(15.dp)
        )

        Spacer(Modifier.height(8.dp))

        Button(
            onClick = {
                if (busqueda.isNotBlank()) {
                    onSeleccionar(busqueda.trim())
                }
            },
            modifier = Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(
                containerColor = AzulCielo
            )
        ) {
            Text("Seleccionar ciudad")
        }

        Spacer(Modifier.height(12.dp))

        Text(
            "La búsqueda meteorológica y los favoritos se conectarán en la siguiente etapa.",
            color = Color.White.copy(alpha = 0.7f),
            fontSize = 11.sp
        )
    }
}

@Composable
private fun AjustesScreen(
    temaOscuro: Boolean,
    unidadFahrenheit: Boolean,
    onTema: (Boolean) -> Unit,
    onUnidad: (Boolean) -> Unit,
    onCerrar: () -> Unit,
    tarjeta: Color,
    texto: Color,
    secundario: Color
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(if (temaOscuro) FondoOscuro else FondoClaro)
            .verticalScroll(rememberScrollState())
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                "Configuración",
                color = texto,
                fontSize = 23.sp,
                fontWeight = FontWeight.Bold
            )
            TextButton(onClick = onCerrar) {
                Text("Cerrar")
            }
        }

        SettingsCard(tarjeta, texto, secundario) {
            Text(
                "Unidad de temperatura",
                color = texto,
                fontWeight = FontWeight.Bold
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Celsius (°C)", color = secundario)
                Switch(
                    checked = unidadFahrenheit,
                    onCheckedChange = onUnidad
                )
                Text("Fahrenheit (°F)", color = secundario)
            }
        }

        SettingsCard(tarjeta, texto, secundario) {
            Text(
                "Apariencia",
                color = texto,
                fontWeight = FontWeight.Bold
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Tema oscuro", color = secundario)
                Switch(
                    checked = temaOscuro,
                    onCheckedChange = onTema
                )
            }
        }

        SettingsCard(tarjeta, texto, secundario) {
            Text("Clima G", color = texto, fontWeight = FontWeight.Bold)
            Text("Clima G · Bacus", color = secundario, fontSize = 13.sp)
            Text("Versión 0.2.0", color = secundario, fontSize = 12.sp)
        }

        SettingsCard(tarjeta, texto, secundario) {
            Text("Integraciones", color = texto, fontWeight = FontWeight.Bold)
            Text("Mapa: pendiente de integración", color = secundario, fontSize = 12.sp)
            Text("Notificaciones: próximamente", color = secundario, fontSize = 12.sp)
            Text("Datos meteorológicos: pendiente", color = secundario, fontSize = 12.sp)
        }

        SettingsCard(tarjeta, texto, secundario) {
            Text("Información", color = texto, fontWeight = FontWeight.Bold)
            Text("Clima G · Bacus Weather", color = secundario, fontSize = 12.sp)
            Text("Aplicación Android nativa", color = secundario, fontSize = 12.sp)
        }
    }
}

@Composable
private fun SettingsCard(
    tarjeta: Color,
    texto: Color,
    secundario: Color,
    content: @Composable ColumnScope.() -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = tarjeta),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            content = content
        )
    }
}

@Composable
private fun SectionTitle(
    title: String,
    color: Color
) {
    Text(
        title,
        color = color,
        fontSize = 17.sp,
        fontWeight = FontWeight.Bold
    )
}
