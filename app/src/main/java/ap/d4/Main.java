package ap.d4;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.view.*;
import android.widget.*;
import android.net.Uri;
import java.io.*;
import org.json.JSONObject;

public class Main extends Activity {
 WebView web;
 PermissionRequest pending;
 ValueCallback<Uri[]> picker;
 boolean active,ready;
 FrameLayout splash;
 boolean elapsed,painted;

 void showBrand(){
  ImageView logo=new ImageView(this);
  logo.setImageResource(R.drawable.ap);
  logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
  splash=new FrameLayout(this){
   @Override protected void onMeasure(int widthSpec,int heightSpec){
    int width=MeasureSpec.getSize(widthSpec);
    int side=Math.round(Math.min(width*.62f,340f*getResources().getDisplayMetrics().density));
    logo.getLayoutParams().width=side;
    logo.getLayoutParams().height=side;
    super.onMeasure(widthSpec,heightSpec);
   }
   @Override protected void dispatchDraw(android.graphics.Canvas canvas){
    super.dispatchDraw(canvas);
    if(!painted && logo.getWidth()>0 && logo.getDrawable()!=null){
     painted=true;
     post(()->postDelayed(()->{elapsed=true;finishBrand();},1000L));
    }
   }
  };
  splash.setBackgroundColor(0xff000000);
  splash.setClickable(true);
  splash.addView(logo,new FrameLayout.LayoutParams(0,0,Gravity.CENTER));
  addContentView(splash,new ViewGroup.LayoutParams(-1,-1));
 }

 void finishBrand(){
  if(splash==null||!elapsed||!ready||isDestroyed())return;
  ((ViewGroup)splash.getParent()).removeView(splash);
  splash=null;
 }

 final String origin="https://d4.invalid/";
 void js(String s){web.post(()->web.evaluateJavascript(s,null));}
 public class Bridge {
  @JavascriptInterface public String read(){return getSharedPreferences("hero",0).getString("db","");}
  @JavascriptInterface public boolean save(String data){return getSharedPreferences("hero",0).edit().putString("db",data).commit();}
 }
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  web.setBackgroundColor(0xff000000);
  FrameLayout root=new FrameLayout(this);
  root.setBackgroundColor(0xff000000);
  root.addView(web,new FrameLayout.LayoutParams(-1,-1));
  setContentView(root);
  if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
  root.setOnApplyWindowInsetsListener((v,i)->{
   if(Build.VERSION.SDK_INT>=30){
    android.graphics.Insets safe=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
   }else v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
   return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:i.consumeSystemWindowInsets();
  });
  root.requestApplyInsets();
  if(b==null)showBrand();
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
   public void onPageFinished(WebView w,String url){ready=true;finishBrand();share();}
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
 protected void onPause(){active=false;if(pending==null)js("window.pauseScan?.()");super.onPause();}
 protected void onStop(){js("window.pauseScan?.()");super.onStop();}
 protected void onDestroy(){web.destroy();super.onDestroy();}
 public void onBackPressed(){js("if(window.backHome)backHome()");}
}
