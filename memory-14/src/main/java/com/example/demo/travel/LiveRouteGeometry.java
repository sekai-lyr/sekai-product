package com.example.demo.travel;
import com.alibaba.fastjson2.*;
import java.util.*;
/** 同一GCJ02坐标系中的短程投影，只用于道路级参考。 */
public final class LiveRouteGeometry {
    private LiveRouteGeometry(){}
    public static double distance(double lon1,double lat1,double lon2,double lat2){
        double x=Math.toRadians(lon2-lon1)*6371000*Math.cos(Math.toRadians((lat1+lat2)/2));
        return Math.hypot(x,Math.toRadians(lat2-lat1)*6371000);
    }
    public static JSONObject locate(JSONObject route,double lon,double lat,double accuracy){
        JSONArray steps=route.getJSONArray("steps");double best=Double.POSITIVE_INFINITY,total=0,bestProgress=0;int selected=-1;
        List<double[]> hits=new ArrayList<>();
        for(int i=0;i<steps.size();i++){
            JSONArray points=steps.getJSONObject(i).getJSONArray("points");double stepBest=Double.POSITIVE_INFINITY;
            for(int j=1;j<points.size();j++){
                JSONArray a=points.getJSONArray(j-1),b=points.getJSONArray(j);
                double ax=Math.toRadians(a.getDoubleValue(0)-lon)*6371000*Math.cos(Math.toRadians(lat)),ay=Math.toRadians(a.getDoubleValue(1)-lat)*6371000;
                double bx=Math.toRadians(b.getDoubleValue(0)-lon)*6371000*Math.cos(Math.toRadians(lat)),by=Math.toRadians(b.getDoubleValue(1)-lat)*6371000;
                double dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),t=len==0?0:Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(len*len)));
                double d=Math.hypot(ax+t*dx,ay+t*dy);stepBest=Math.min(stepBest,d);
                if(d<best){best=d;selected=i;bestProgress=total+len*t;}total+=len;
            }
            hits.add(new double[]{i,stepBest});
        }
        if(selected<0)throw new IllegalArgumentException("路线没有可匹配线段");
        int index=selected;double minimum=best;
        boolean ambiguous=hits.stream().anyMatch(hit->Math.abs(hit[0]-index)>1&&hit[1]<=minimum+Math.max(accuracy,5));
        return JSONObject.of("distanceToRouteMeters",Math.round(best),"remainingRouteMeters",Math.round(Math.max(0,total-bestProgress)),
                "currentStep",index,"mapInstruction",steps.getJSONObject(index).getString("instruction"),"road",steps.getJSONObject(index).getString("road"),"ambiguous",ambiguous);
    }
}
