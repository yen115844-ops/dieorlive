package com.trancongtien.dieorlive

import android.appwidget.AppWidgetManager
import android.content.SharedPreferences
import android.widget.RemoteViews
import es.antonborri.home_widget.HomeWidgetLaunchIntent
import es.antonborri.home_widget.HomeWidgetProvider

/**
 * App Widget Provider cho Die or Live.
 * Đọc dữ liệu từ HomeWidget (SharedPreferences "HomeWidgetPreferences") và hiển thị
 * trạng thái điểm danh, streak, tổng lần điểm danh. Chạm widget mở app.
 */
class DieOrLiveWidgetProvider : HomeWidgetProvider() {

    override fun onUpdate(
        context: android.content.Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray,
        widgetData: SharedPreferences,
    ) {
        appWidgetIds.forEach { widgetId ->
            val views = RemoteViews(context.packageName, R.layout.die_or_live_widget_layout).apply {
                setTextViewText(R.id.widget_title, "Die or Live")

                val checkedInToday = widgetData.getBoolean(WidgetKeys.checkedInToday, false)
                setTextViewText(
                    R.id.widget_status,
                    if (checkedInToday) "Đã điểm danh hôm nay ✓" else "Chưa điểm danh hôm nay"
                )

                val streak = widgetData.getInt(WidgetKeys.streak, 0)
                setTextViewText(R.id.widget_streak, streak.toString())
                setTextViewText(R.id.widget_streak_label, "Streak: ")

                val totalCheckIns = widgetData.getInt(WidgetKeys.totalCheckIns, 0)
                setTextViewText(R.id.widget_total, totalCheckIns.toString())
                setTextViewText(R.id.widget_total_label, "Tổng: ")

                val pendingIntent = HomeWidgetLaunchIntent.getActivity(
                    context,
                    MainActivity::class.java,
                    null
                )
                setOnClickPendingIntent(R.id.widget_container, pendingIntent)
            }
            appWidgetManager.updateAppWidget(widgetId, views)
        }
    }

    private object WidgetKeys {
        const val checkedInToday = "checked_in_today"
        const val streak = "streak"
        const val totalCheckIns = "total_check_ins"
    }
}
