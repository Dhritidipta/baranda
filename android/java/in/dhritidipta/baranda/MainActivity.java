package in.dhritidipta.baranda;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.Window;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Shows the page in assets/baranda.html and does for it what a page can't. */
public final class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/baranda.html";
    private static final int REQUEST_NOTIFY = 1;
    private static final int REQUEST_SAVE = 2;
    private static final int REQUEST_OPEN = 3;
    private static final int MAX_BACKUP_BYTES = 5_000_000;
    private static final int BUZZ_MS = 18;

    private WebView page;
    private String plantToOpen;
    private String cuttingToOpen;
    private String textToSave;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        page.setBackgroundColor(getColor(R.color.wall));
        page.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowContentAccess(false);
        page.addJavascriptInterface(new PageBridge(this), "BarandaNative");
        page.setWebViewClient(new PageClient());
        setContentView(page);
        // After a restart by the system the old intent comes back; don't act on it twice.
        if (state == null) readIntent(getIntent());
        page.loadUrl(PAGE);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        readIntent(intent);
        openWhatWaits();
    }

    private void readIntent(Intent intent) {
        plantToOpen = intent.getStringExtra(Intents.EXTRA_ID);
        cuttingToOpen = Intents.cuttingIn(intent);
    }

    @Override
    protected void onResume() {
        super.onResume();
        page.onResume();
        run("baranda.wakeUp()");
    }

    @Override
    protected void onPause() {
        page.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        page.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        page.evaluateJavascript("Boolean(window.baranda && baranda.back())",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String handled) {
                        if (!"true".equals(handled)) finish();
                    }
                });
    }

    void setBarColors(String top, String bottom) {
        int status = Color.parseColor(top);
        int navigation = Color.parseColor(bottom);
        Window window = getWindow();
        window.setStatusBarColor(status);
        window.setNavigationBarColor(navigation);
        int flags = 0;
        if (isLight(status)) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (isLight(navigation)) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        window.getDecorView().setSystemUiVisibility(flags);
    }

    private static boolean isLight(int color) {
        return Color.luminance(color) > 0.25f;
    }

    void buzz() {
        Vibrator vibrator = getSystemService(Vibrator.class);
        if (vibrator != null && vibrator.hasVibrator()) {
            vibrator.vibrate(VibrationEffect.createOneShot(
                    BUZZ_MS, VibrationEffect.DEFAULT_AMPLITUDE));
        }
    }

    void askToNotify() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(
                    new String[] {Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFY);
        } else {
            answerWhetherNotificationsWork();
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        if (request == REQUEST_NOTIFY) answerWhetherNotificationsWork();
    }

    private void answerWhetherNotificationsWork() {
        boolean allowed = getSystemService(NotificationManager.class).areNotificationsEnabled();
        answer(String.valueOf(allowed));
    }

    void saveBackup(String name, String text) {
        textToSave = text;
        start(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, name), REQUEST_SAVE);
    }

    void openBackup() {
        // File apps disagree on the type of a .json file, so all are offered and the page checks.
        start(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*"), REQUEST_OPEN);
    }

    private void start(Intent intent, int request) {
        try {
            startActivityForResult(intent, request);
        } catch (ActivityNotFoundException e) {
            tell(R.string.no_file_app);
            answer("null");
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri file = result == RESULT_OK && data != null ? data.getData() : null;
        if (file == null) {
            answer("null");
            return;
        }
        try {
            if (request == REQUEST_SAVE) {
                write(file);
                answer("true");
            } else if (request == REQUEST_OPEN) {
                answer(JSONObject.quote(read(file)));
            }
        } catch (IOException | SecurityException e) {
            tell(R.string.file_failed);
            answer("null");
        }
    }

    private void write(Uri file) throws IOException {
        if (textToSave == null) throw new IOException("Nothing to save");
        try (OutputStream out = getContentResolver().openOutputStream(file, "wt")) {
            if (out == null) throw new IOException("No stream");
            out.write(textToSave.getBytes(StandardCharsets.UTF_8));
        }
        textToSave = null;
    }

    private String read(Uri file) throws IOException {
        try (InputStream in = getContentResolver().openInputStream(file)) {
            if (in == null) throw new IOException("No stream");
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[16_384];
            for (int n = in.read(buffer); n >= 0; n = in.read(buffer)) {
                bytes.write(buffer, 0, n);
                if (bytes.size() > MAX_BACKUP_BYTES) throw new IOException("Too large");
            }
            return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private void tell(int message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    private void answer(String json) {
        run("baranda.answer(" + json + ")");
    }

    /** The page must be loaded before it can show the plant or the cutting it was opened for. */
    private void openWhatWaits() {
        if (plantToOpen != null) run("baranda.open(" + JSONObject.quote(plantToOpen) + ")");
        if (cuttingToOpen != null) {
            run("baranda.receiveCutting(" + JSONObject.quote(cuttingToOpen) + ")");
        }
        plantToOpen = null;
        cuttingToOpen = null;
    }

    private void run(String script) {
        page.evaluateJavascript("if (window.baranda) " + script, null);
    }

    private final class PageClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            // The page has no links, so anything trying to leave it is a mistake.
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            openWhatWaits();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Android may reclaim the page's memory in the background. Start it afresh.
            recreate();
            return true;
        }
    }
}
