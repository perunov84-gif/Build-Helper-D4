package ap.d4;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.view.*;
import android.widget.*;
import android.speech.tts.TextToSpeech;
import android.media.*;
import android.net.Uri;
import java.io.*;
import java.util.Locale;
import org.json.JSONObject;

public class Main extends Activity {
 WebView web;
 TextToSpeech voice;
 ToneGenerator tone;
 PermissionRequest pending;
 ValueCallback<Uri[]> picker;
 boolean active,ready;
 final String origin="https://d4.invalid/";
 void js(String s){web.post(()->web.evaluateJavascript(s,null));}
 public class Bridge {
  @JavascriptInterface public String read(){return getSharedPreferences("hero",0).getString("db","");}
  @JavascriptInterface public boolean save(String data){return getSharedPreferences("hero",0).edit().putString("db",data).commit();}
  @JavascriptInterface public void speak(String s){runOnUiThread(()->{if(active&&voice!=null)voice.speak(s,0,null,"hint");});}
  @JavascriptInterface public void beep(){if(tone!=null)tone.startTone(ToneGenerator.TONE_PROP_ACK,150);}
 }
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  web.setBackgroundColor(0xff000000);
  web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  setContentView(web);
  ImageView ap=new ImageView(this);
  ap.setBackgroundColor(0xff000000);
  ap.setScaleType(ImageView.ScaleType.FIT_CENTER);
  ap.setImageResource(R.drawable.ap);
  addContentView(ap,new ViewGroup.LayoutParams(-1,-1));
  ap.addOnLayoutChangeListener((v,l,t,r,h,x,y,z,w)->{int pad=(int)((r-Math.min(.62*r,340*getResources().getDisplayMetrics().density))/2);v.setPadding(pad,0,pad,0);});
  ap.postOnAnimation(()->ap.postDelayed(()->ap.setVisibility(View.GONE),1000));
  try{tone=new ToneGenerator(AudioManager.STREAM_MUSIC,70);}catch(Exception ignored){}
  voice=new TextToSpeech(this,status->{if(status==0&&voice!=null)voice.setLanguage(new Locale("ru"));});
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);
  s.setCacheMode(WebSettings.LOAD_NO_CACHE);
  s.setMediaPlaybackRequiresUserGesture(false);
  web.addJavascriptInterface(new Bridge(),"Android");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String url=r.getUrl().toString();
    if(url.startsWith(origin)){
     String p=url.substring(origin.length());
     if(p.matches("[a-zA-Z0-9._-]+"))try{return new WebResourceResponse(p.endsWith(".js")?"application/javascript":p.endsWith(".html")?"text/html":"application/octet-stream",p.endsWith("data")?null:"UTF-8",getAssets().open(p));}catch(Exception ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
   public void onPageFinished(WebView w,String url){ready=true;share();}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest p){
    if(!active||!"d4.invalid".equals(p.getOrigin().getHost())){p.deny();return;}
    pending=p;
    if(checkSelfPermission("android.permission.CAMERA")==android.content.pm.PackageManager.PERMISSION_GRANTED)grant();
    else requestPermissions(new String[]{"android.permission.CAMERA"},1);
   }
   public void onPermissionRequestCanceled(PermissionRequest p){if(p==pending)pending=null;}
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> c,FileChooserParams p){
    picker=c;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),2);return true;}catch(Exception ex){picker=null;return false;}
   }
  });
  web.loadUrl(origin+"index.html");
 }
 void grant(){if(pending!=null){if(checkSelfPermission("android.permission.CAMERA")==android.content.pm.PackageManager.PERMISSION_GRANTED)pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else pending.deny();pending=null;}}
 public void onRequestPermissionsResult(int code,String[] p,int[] results){grant();}
 protected void onActivityResult(int code,int result,Intent i){if(picker!=null){picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,i));picker=null;}}
 protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);share();}
 void share(){
  Intent i=getIntent();
  if(!ready||!Intent.ACTION_SEND.equals(i.getAction()))return;
  setIntent(new Intent());
  Uri u=i.getParcelableExtra(Intent.EXTRA_STREAM);
  if(u==null||!"content".equals(u.getScheme()))return;
  new Thread(()->{
   try(InputStream in=getContentResolver().openInputStream(u)){
    ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
    while((n=in.read(buf))>0){if(out.size()+n>12000000)throw new IOException();out.write(buf,0,n);}
    js("shared('data:image/jpeg;base64,"+android.util.Base64.encodeToString(out.toByteArray(),2)+"')");
   }catch(Exception e){js("alert('Не удалось открыть изображение до 12 МБ')");}
  }).start();
 }
 protected void onResume(){super.onResume();active=true;}
 protected void onPause(){active=false;if(voice!=null)voice.stop();if(pending==null)js("window.pauseScan?.()");super.onPause();}
 protected void onStop(){js("window.pauseScan?.()");super.onStop();}
 protected void onDestroy(){if(voice!=null)voice.shutdown();if(tone!=null)tone.release();web.destroy();super.onDestroy();}
 public void onBackPressed(){js("if(window.backHome)backHome()");}
}



