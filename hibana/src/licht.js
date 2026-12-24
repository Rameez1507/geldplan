// Schlanke Beleuchtung fuer die Brille: ersetzt die schwere Standardrechnung von three.js in allen Materialien.
// Sonne mit weichem Schatten (4 Proben statt 17), Himmelslicht, Spiegelung aus gerechnetem Himmel statt Umgebungskarte
import {T} from './core.js';
const C=T.ShaderChunk;
C.lights_physical_pars_fragment=`
#ifdef WOLK
uniform sampler2D skA;
#endif
/** Spiegelbild der Umgebung: Himmel, ferne Haeuserkante, Boden. ambientLightColor traegt die Zenitfarbe */
vec3 umwelt(vec3 r,float ro){float w=.03+ro*.7;
#ifdef USE_FOG
vec3 h=fogColor;
#else
vec3 h=ambientLightColor;
#endif
vec3 c=mix(h,ambientLightColor,sqrt(clamp(r.y,0.,1.)));
#ifdef WOLK
if(ro<.4&&r.y>.0){vec4 k=textureLod(skA,vec2(atan(r.z,r.x)/6.2831853+.5,sqrt(r.y)),0.);c=mix(c,c*(1.-k.a)+k.rgb*(1.-.7*uNight),1.-ro*2.5);}
#endif
float e=.05+.05*sin(r.x*9.+r.z*4.)+.04*sin(r.z*21.-r.x*13.);c*=mix(.42,1.,smoothstep(e-w,e+w,r.y));return mix(h*.3,c,smoothstep(-w,w,r.y));}`;
C.envmap_physical_pars_fragment='';C.lights_physical_fragment='';C.lights_fragment_maps='';C.lights_fragment_end='';
C.lights_fragment_begin=`{
vec3 dn=max(abs(dFdx(nonPerturbedNormal)),abs(dFdy(nonPerturbedNormal)));float ro=clamp(roughnessFactor+max(max(dn.x,dn.y),dn.z),.06,1.),a2=ro*ro;a2*=a2;
vec3 kd=diffuseColor.rgb*(1.-metalnessFactor),f0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor),V=normalize(vViewPosition);

#ifdef WOLK
f0=mix(f0,vec3(.3),gFac);
#endif
vec3 L=directionalLights[0].direction;float nl=dot(normal,L);
#if NUM_DIR_LIGHT_SHADOWS>0
if(nl>0.&&receiveShadow)nl*=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,1.,vDirectionalShadowCoord[0]);
#endif
if(nl>0.){vec3 H=normalize(L+V);float nh=max(dot(normal,H),0.),lh=max(dot(L,H),.0),d=nh*nh*(a2-1.)+1.00001,sp=min(a2/(d*d*max(.1,lh*lh)*(ro*4.+2.)),60.);vec3 li=directionalLights[0].color*nl*RECIPROCAL_PI;reflectedLight.directDiffuse+=kd*li;reflectedLight.directSpecular+=f0*sp*li;}

#if NUM_POINT_LIGHTS>0
if(pointLights[0].color.r+pointLights[0].color.g>.001){vec3 q=pointLights[0].position+vViewPosition;float l2=dot(q,q),x=pointLights[0].distance>0.?l2/(pointLights[0].distance*pointLights[0].distance):0.,at=pow(max(l2,.01),-.5*pointLights[0].decay)*pow2(clamp(1.-x*x,0.,1.));reflectedLight.directDiffuse+=kd*pointLights[0].color*RECIPROCAL_PI*at*clamp(dot(normal,q*inversesqrt(l2)),0.,1.);}
#endif
reflectedLight.indirectDiffuse+=kd*RECIPROCAL_PI*mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5+.5*dot(normal,hemisphereLights[0].direction));
float nv=1.-clamp(dot(normal,V),0.,1.);nv*=nv;nv*=nv;vec3 fr=mix(f0,max(f0,vec3(1.-ro)),nv)/(a2+1.);
reflectedLight.indirectSpecular+=umwelt(inverseTransformDirection(reflect(-V,normal),viewMatrix),ro)*fr*UMW;}`;
C.lights_physical_pars_fragment+='\n#define UMW .5\n';
{const s=C.shadowmap_pars_fragment,i=s.indexOf('float getShadow('),j=s.indexOf('float cubeToUV')>0?s.lastIndexOf('#if NUM_POINT_LIGHT_SHADOWS',s.indexOf('float cubeToUV')):-1;
  C.shadowmap_pars_fragment=s.slice(0,i)+`float getShadow(sampler2D m,vec2 sz,float it,float bias,float rad,vec4 c){c.xyz/=c.w;c.z+=bias;vec2 e=abs(c.xy-.5);float m1=max(e.x,e.y);if(m1>.498||c.z>1.||it<.01)return 1.;
vec2 p=c.xy*sz-.5,f=fract(p),b=(floor(p)+.5)/sz,o=1./sz;float s=mix(mix(texture2DCompare(m,b,c.z),texture2DCompare(m,b+vec2(o.x,0.),c.z),f.x),mix(texture2DCompare(m,b+vec2(0.,o.y),c.z),texture2DCompare(m,b+o,c.z),f.x),f.y);return mix(1.,mix(s,1.,smoothstep(.42,.498,m1)),it);}
#endif`;if(i<0)throw Error('getShadow')}
