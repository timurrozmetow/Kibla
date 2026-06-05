package com.kibla.widget

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.kibla.widget.work.SummaryWorker

/**
 * Единственный экран приложения.
 *
 * Объясняет, что виджет настраивается через файл Config.kt, и даёт кнопку
 * "Обновить сейчас", которая ставит разовую задачу воркера. Также при старте
 * приложения планируется периодическое обновление (~30 минут).
 */
class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Планируем периодическое обновление при старте приложения (идемпотентно).
        SummaryWorker.schedulePeriodic(applicationContext)

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    ConfigScreen()
                }
            }
        }
    }
}

@Composable
private fun ConfigScreen() {
    val context = LocalContext.current
    var refreshRequested by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = "Kibla Widget",
            style = MaterialTheme.typography.headlineSmall
        )
        Spacer(Modifier.height(12.dp))
        Text(
            text = "Виджет показывает сводку по активным задачам на домашнем экране " +
                "и обновляется примерно раз в 30 минут.",
            style = MaterialTheme.typography.bodyMedium
        )
        Spacer(Modifier.height(16.dp))
        Text(
            text = "Настройка адреса бэкенда и ключа доступа делается в файле " +
                "Config.kt (константы BASE_URL и WIDGET_API_KEY). Это единственное " +
                "место, где задаются эти значения.",
            style = MaterialTheme.typography.bodyMedium
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = "Текущий эндпоинт: ${Config.SUMMARY_URL}",
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(Modifier.height(24.dp))
        Button(onClick = {
            SummaryWorker.runOnce(context.applicationContext)
            refreshRequested = true
        }) {
            Text("Обновить сейчас")
        }
        if (refreshRequested) {
            Spacer(Modifier.height(12.dp))
            Text(
                text = "Запрос на обновление поставлен в очередь.",
                style = MaterialTheme.typography.bodySmall
            )
        }
    }
}
