package games.rpmods.fighters;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

public final class MainActivity extends Activity {
    private WebView game;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setWebChromeClient(new android.webkit.WebChromeClient());
        game.setSystemUiVisibility(5894);
        game.setKeepScreenOn(true);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        setContentView(game);
        game.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        game.setSystemUiVisibility(5894);
    }
}
