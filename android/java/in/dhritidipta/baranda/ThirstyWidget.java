package in.dhritidipta.baranda;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.util.List;

/** The home screen widget: what is due next, each with a button to tick it off. */
public final class ThirstyWidget extends AppWidgetProvider {
    private static final int[] ROWS = {R.id.row1, R.id.row2, R.id.row3, R.id.row4};
    private static final int[] ICONS = {R.id.icon1, R.id.icon2, R.id.icon3, R.id.icon4};
    private static final int[] NAMES = {R.id.name1, R.id.name2, R.id.name3, R.id.name4};
    private static final int[] DUES = {R.id.due1, R.id.due2, R.id.due3, R.id.due4};
    private static final int[] DONES = {R.id.done1, R.id.done2, R.id.done3, R.id.done4};

    private static final int ROW_DP = 48;
    private static final int PADDING_DP = 14;
    private static final int DEFAULT_HEIGHT_DP = 110;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        DueList list = new GardenStore(context).loadDueList();
        for (int id : ids) {
            int height = manager.getAppWidgetOptions(id)
                    .getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            manager.updateAppWidget(id, build(context, list, LocalDate.now(), rowsFor(height)));
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context, AppWidgetManager manager, int id, Bundle options) {
        onUpdate(context, manager, new int[] {id});
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        // Null on devices without widgets.
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ThirstyWidget.class));
        if (ids.length > 0) new ThirstyWidget().onUpdate(context, manager, ids);
    }

    static int rowsFor(int heightDp) {
        int height = heightDp > 0 ? heightDp : DEFAULT_HEIGHT_DP;
        return Math.max(1, Math.min(ROWS.length, (height - PADDING_DP) / ROW_DP));
    }

    static RemoteViews build(Context context, DueList list, LocalDate today, int rows) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
        List<DueList.Item> items = list.inOrder(today);
        views.setOnClickPendingIntent(R.id.widget, Intents.openApp(context));
        views.setViewVisibility(R.id.empty, items.isEmpty() ? View.VISIBLE : View.GONE);
        for (int i = 0; i < ROWS.length; i++) {
            if (i >= rows || i >= items.size()) {
                views.setViewVisibility(ROWS[i], View.GONE);
                continue;
            }
            DueList.Item item = items.get(i);
            int daysLeft = item.daysLeft(today);
            views.setViewVisibility(ROWS[i], View.VISIBLE);
            views.setImageViewResource(ICONS[i],
                    daysLeft <= 0 ? R.drawable.plant_thirsty : R.drawable.plant_happy);
            views.setTextViewText(NAMES[i], item.name);
            views.setTextViewText(DUES[i], Words.due(context.getResources(), daysLeft));
            views.setContentDescription(
                    DONES[i], context.getString(R.string.did_it_named, item.name));
            views.setOnClickPendingIntent(ROWS[i], Intents.openPlant(context, item.id));
            views.setOnClickPendingIntent(DONES[i], Intents.markDone(context, item.id));
        }
        return views;
    }
}
