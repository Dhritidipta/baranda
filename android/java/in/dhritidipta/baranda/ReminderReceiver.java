package in.dhritidipta.baranda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The daily alarm. */
public final class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        // Yesterday's may still be there, and replacing it would make no sound.
        Reminder.hide(context);
        Reminder.show(context);
        Reminder.schedule(context);
        ThirstyWidget.refreshAll(context);
    }
}
