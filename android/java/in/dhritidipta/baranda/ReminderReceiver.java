package in.dhritidipta.baranda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The daily alarm. */
public final class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Reminder.show(context);
        Reminder.schedule(context);
        ThirstyWidget.refreshAll(context);
    }
}
