var no=Object.create;var Cr=Object.defineProperty;var io=Object.getOwnPropertyDescriptor;var oo=Object.getOwnPropertyNames;var so=Object.getPrototypeOf,ao=Object.prototype.hasOwnProperty;var co=(t,e)=>()=>(e||t((e={exports:{}}).exports,e),e.exports),It=(t,e)=>{for(var r in e)Cr(t,r,{get:e[r],enumerable:!0})},lo=(t,e,r,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of oo(e))!ao.call(t,i)&&i!==r&&Cr(t,i,{get:()=>e[i],enumerable:!(n=io(e,i))||n.enumerable});return t};var Yn=(t,e,r)=>(r=t!=null?no(so(t)):{},lo(e||!t||!t.__esModule?Cr(r,"default",{value:t,enumerable:!0}):r,t));var Qr=co((Is,Zr)=>{"use strict";var d={};d.generateIdentifier=function(){return Math.random().toString(36).substring(2,12)};d.localCName=d.generateIdentifier();d.splitLines=function(t){return t.trim().split(`
`).map(e=>e.trim())};d.splitSections=function(t){return t.split(`
m=`).map((r,n)=>(n>0?"m="+r:r).trim()+`\r
`)};d.getDescription=function(t){let e=d.splitSections(t);return e&&e[0]};d.getMediaSections=function(t){let e=d.splitSections(t);return e.shift(),e};d.matchPrefix=function(t,e){return d.splitLines(t).filter(r=>r.indexOf(e)===0)};d.parseCandidate=function(t){let e;t.indexOf("a=candidate:")===0?e=t.substring(12).split(" "):e=t.substring(10).split(" ");let r={foundation:e[0],component:{1:"rtp",2:"rtcp"}[e[1]]||e[1],protocol:e[2].toLowerCase(),priority:parseInt(e[3],10),ip:e[4],address:e[4],port:parseInt(e[5],10),type:e[7]};for(let n=8;n<e.length;n+=2)switch(e[n]){case"raddr":r.relatedAddress=e[n+1];break;case"rport":r.relatedPort=parseInt(e[n+1],10);break;case"tcptype":r.tcpType=e[n+1];break;case"ufrag":r.ufrag=e[n+1],r.usernameFragment=e[n+1];break;default:r[e[n]]===void 0&&(r[e[n]]=e[n+1]);break}return r};d.writeCandidate=function(t){let e=[];e.push(t.foundation);let r=t.component;r==="rtp"?e.push(1):r==="rtcp"?e.push(2):e.push(r),e.push(t.protocol.toUpperCase()),e.push(t.priority),e.push(t.address||t.ip),e.push(t.port);let n=t.type;return e.push("typ"),e.push(n),n!=="host"&&t.relatedAddress&&t.relatedPort!==void 0&&(e.push("raddr"),e.push(t.relatedAddress),e.push("rport"),e.push(t.relatedPort)),t.tcpType&&t.protocol.toLowerCase()==="tcp"&&(e.push("tcptype"),e.push(t.tcpType)),(t.usernameFragment||t.ufrag)&&(e.push("ufrag"),e.push(t.usernameFragment||t.ufrag)),"candidate:"+e.join(" ")};d.parseIceOptions=function(t){return t.substring(14).split(" ")};d.parseRtpMap=function(t){let e=t.substring(9).split(" "),r={payloadType:parseInt(e.shift(),10)};return e=e[0].split("/"),r.name=e[0],r.clockRate=parseInt(e[1],10),r.channels=e.length===3?parseInt(e[2],10):1,r.numChannels=r.channels,r};d.writeRtpMap=function(t){let e=t.payloadType;t.preferredPayloadType!==void 0&&(e=t.preferredPayloadType);let r=t.channels||t.numChannels||1;return"a=rtpmap:"+e+" "+t.name+"/"+t.clockRate+(r!==1?"/"+r:"")+`\r
`};d.parseExtmap=function(t){let e=t.substring(9).split(" ");return{id:parseInt(e[0],10),direction:e[0].indexOf("/")>0?e[0].split("/")[1]:"sendrecv",uri:e[1],attributes:e.slice(2).join(" ")}};d.writeExtmap=function(t){return"a=extmap:"+(t.id||t.preferredId)+(t.direction&&t.direction!=="sendrecv"?"/"+t.direction:"")+" "+t.uri+(t.attributes?" "+t.attributes:"")+`\r
`};d.parseFmtp=function(t){let e={},r=t.substring(t.indexOf(" ")+1).split(";");for(let n=0;n<r.length;n++){let[i,...s]=r[n].trim().split("=");e[i.trim()]=s.length?s.join("="):void 0}return e};d.writeFmtp=function(t){let e="",r=t.payloadType;if(t.preferredPayloadType!==void 0&&(r=t.preferredPayloadType),t.parameters&&Object.keys(t.parameters).length){let n=[];Object.keys(t.parameters).forEach(i=>{t.parameters[i]!==void 0?n.push(i+"="+t.parameters[i]):n.push(i)}),e+="a=fmtp:"+r+" "+n.join(";")+`\r
`}return e};d.parseRtcpFb=function(t){let e=t.substring(t.indexOf(" ")+1).split(" ");return{type:e.shift(),parameter:e.join(" ")}};d.writeRtcpFb=function(t){let e="",r=t.payloadType;return t.preferredPayloadType!==void 0&&(r=t.preferredPayloadType),t.rtcpFeedback&&t.rtcpFeedback.length&&t.rtcpFeedback.forEach(n=>{e+="a=rtcp-fb:"+r+" "+n.type+(n.parameter&&n.parameter.length?" "+n.parameter:"")+`\r
`}),e};d.parseSsrcMedia=function(t){let e=t.indexOf(" "),r={ssrc:parseInt(t.substring(7,e),10)},n=t.indexOf(":",e);return n>-1?(r.attribute=t.substring(e+1,n),r.value=t.substring(n+1)):r.attribute=t.substring(e+1),r};d.parseSsrcGroup=function(t){let e=t.substring(13).split(" ");return{semantics:e.shift(),ssrcs:e.map(r=>parseInt(r,10))}};d.getMid=function(t){let e=d.matchPrefix(t,"a=mid:")[0];if(e)return e.substring(6)};d.parseFingerprint=function(t){let e=t.substring(14).split(" ");return{algorithm:e[0].toLowerCase(),value:e[1].toUpperCase()}};d.getDtlsParameters=function(t,e){return{role:"auto",fingerprints:d.matchPrefix(t+e,"a=fingerprint:").map(d.parseFingerprint)}};d.writeDtlsParameters=function(t,e){let r="a=setup:"+e+`\r
`;return t.fingerprints.forEach(n=>{r+="a=fingerprint:"+n.algorithm+" "+n.value+`\r
`}),r};d.parseCryptoLine=function(t){let e=t.substring(9).split(" ");return{tag:parseInt(e[0],10),cryptoSuite:e[1],keyParams:e[2],sessionParams:e.slice(3)}};d.writeCryptoLine=function(t){return"a=crypto:"+t.tag+" "+t.cryptoSuite+" "+(typeof t.keyParams=="object"?d.writeCryptoKeyParams(t.keyParams):t.keyParams)+(t.sessionParams?" "+t.sessionParams.join(" "):"")+`\r
`};d.parseCryptoKeyParams=function(t){if(t.indexOf("inline:")!==0)return null;let e=t.substring(7).split("|");return{keyMethod:"inline",keySalt:e[0],lifeTime:e[1],mkiValue:e[2]?e[2].split(":")[0]:void 0,mkiLength:e[2]?e[2].split(":")[1]:void 0}};d.writeCryptoKeyParams=function(t){return t.keyMethod+":"+t.keySalt+(t.lifeTime?"|"+t.lifeTime:"")+(t.mkiValue&&t.mkiLength?"|"+t.mkiValue+":"+t.mkiLength:"")};d.getCryptoParameters=function(t,e){return d.matchPrefix(t+e,"a=crypto:").map(d.parseCryptoLine)};d.getIceParameters=function(t,e){let r=d.matchPrefix(t+e,"a=ice-ufrag:")[0],n=d.matchPrefix(t+e,"a=ice-pwd:")[0];return r&&n?{usernameFragment:r.substring(12),password:n.substring(10)}:null};d.writeIceParameters=function(t){let e="a=ice-ufrag:"+t.usernameFragment+`\r
a=ice-pwd:`+t.password+`\r
`;return t.iceLite&&(e+=`a=ice-lite\r
`),e};d.parseRtpParameters=function(t){let e={codecs:[],headerExtensions:[],fecMechanisms:[],rtcp:[]},n=d.splitLines(t)[0].split(" ");e.profile=n[2];for(let s=3;s<n.length;s++){let a=n[s],o=d.matchPrefix(t,"a=rtpmap:"+a+" ")[0];if(o){let c=d.parseRtpMap(o),l=d.matchPrefix(t,"a=fmtp:"+a+" ");switch(c.parameters=l.length?d.parseFmtp(l[0]):{},c.rtcpFeedback=d.matchPrefix(t,"a=rtcp-fb:"+a+" ").map(d.parseRtcpFb),e.codecs.push(c),c.name.toUpperCase()){case"RED":case"ULPFEC":e.fecMechanisms.push(c.name.toUpperCase());break;default:break}}}d.matchPrefix(t,"a=extmap:").forEach(s=>{e.headerExtensions.push(d.parseExtmap(s))});let i=d.matchPrefix(t,"a=rtcp-fb:* ").map(d.parseRtcpFb);return e.codecs.forEach(s=>{i.forEach(a=>{s.rtcpFeedback.find(c=>c.type===a.type&&c.parameter===a.parameter)||s.rtcpFeedback.push(a)})}),e};d.writeRtpDescription=function(t,e){let r="";r+="m="+t+" ",r+=e.codecs.length>0?"9":"0",r+=" "+(e.profile||"UDP/TLS/RTP/SAVPF")+" ",r+=e.codecs.map(i=>i.preferredPayloadType!==void 0?i.preferredPayloadType:i.payloadType).join(" ")+`\r
`,r+=`c=IN IP4 0.0.0.0\r
`,r+=`a=rtcp:9 IN IP4 0.0.0.0\r
`,e.codecs.forEach(i=>{r+=d.writeRtpMap(i),r+=d.writeFmtp(i),r+=d.writeRtcpFb(i)});let n=0;return e.codecs.forEach(i=>{i.maxptime>n&&(n=i.maxptime)}),n>0&&(r+="a=maxptime:"+n+`\r
`),e.headerExtensions&&e.headerExtensions.forEach(i=>{r+=d.writeExtmap(i)}),r};d.parseRtpEncodingParameters=function(t){let e=[],r=d.parseRtpParameters(t),n=r.fecMechanisms.indexOf("RED")!==-1,i=r.fecMechanisms.indexOf("ULPFEC")!==-1,s=d.matchPrefix(t,"a=ssrc:").map(f=>d.parseSsrcMedia(f)).filter(f=>f.attribute==="cname"),a=s.length>0&&s[0].ssrc,o,c=d.matchPrefix(t,"a=ssrc-group:FID").map(f=>f.substring(17).split(" ").map(p=>parseInt(p,10)));c.length>0&&c[0].length>1&&c[0][0]===a&&(o=c[0][1]),r.codecs.forEach(f=>{if(f.name.toUpperCase()==="RTX"&&f.parameters.apt){let u={ssrc:a,codecPayloadType:parseInt(f.parameters.apt,10)};a&&o&&(u.rtx={ssrc:o}),e.push(u),n&&(u=JSON.parse(JSON.stringify(u)),u.fec={ssrc:a,mechanism:i?"red+ulpfec":"red"},e.push(u))}}),e.length===0&&a&&e.push({ssrc:a});let l=d.matchPrefix(t,"b=");return l.length&&(l[0].indexOf("b=TIAS:")===0?l=parseInt(l[0].substring(7),10):l[0].indexOf("b=AS:")===0?l=parseInt(l[0].substring(5),10)*1e3*.95-2e3*8:l=void 0,e.forEach(f=>{f.maxBitrate=l})),e};d.parseRtcpParameters=function(t){let e={},r=d.matchPrefix(t,"a=ssrc:").map(s=>d.parseSsrcMedia(s)).filter(s=>s.attribute==="cname")[0];r&&(e.cname=r.value,e.ssrc=r.ssrc);let n=d.matchPrefix(t,"a=rtcp-rsize");e.reducedSize=n.length>0,e.compound=n.length===0;let i=d.matchPrefix(t,"a=rtcp-mux");return e.mux=i.length>0,e};d.writeRtcpParameters=function(t){let e="";return t.reducedSize&&(e+=`a=rtcp-rsize\r
`),t.mux&&(e+=`a=rtcp-mux\r
`),t.ssrc!==void 0&&t.cname&&(e+="a=ssrc:"+t.ssrc+" cname:"+t.cname+`\r
`),e};d.parseMsid=function(t){let e,r=d.matchPrefix(t,"a=msid:");if(r.length===1)return e=r[0].substring(7).split(" "),{stream:e[0],track:e[1]};let n=d.matchPrefix(t,"a=ssrc:").map(i=>d.parseSsrcMedia(i)).filter(i=>i.attribute==="msid");if(n.length>0)return e=n[0].value.split(" "),{stream:e[0],track:e[1]}};d.parseSctpDescription=function(t){let e=d.parseMLine(t),r=d.matchPrefix(t,"a=max-message-size:"),n;r.length>0&&(n=parseInt(r[0].substring(19),10)),isNaN(n)&&(n=65536);let i=d.matchPrefix(t,"a=sctp-port:");if(i.length>0)return{port:parseInt(i[0].substring(12),10),protocol:e.fmt,maxMessageSize:n};let s=d.matchPrefix(t,"a=sctpmap:");if(s.length>0){let a=s[0].substring(10).split(" ");return{port:parseInt(a[0],10),protocol:a[1],maxMessageSize:n}}};d.writeSctpDescription=function(t,e){let r=[];return t.protocol!=="DTLS/SCTP"?r=["m="+t.kind+" 9 "+t.protocol+" "+e.protocol+`\r
`,`c=IN IP4 0.0.0.0\r
`,"a=sctp-port:"+e.port+`\r
`]:r=["m="+t.kind+" 9 "+t.protocol+" "+e.port+`\r
`,`c=IN IP4 0.0.0.0\r
`,"a=sctpmap:"+e.port+" "+e.protocol+` 65535\r
`],e.maxMessageSize!==void 0&&r.push("a=max-message-size:"+e.maxMessageSize+`\r
`),r.join("")};d.generateSessionId=function(){return Math.random().toString().substr(2,22)};d.writeSessionBoilerplate=function(t,e,r){let n,i=e!==void 0?e:2;return t?n=t:n=d.generateSessionId(),`v=0\r
o=`+(r||"thisisadapterortc")+" "+n+" "+i+` IN IP4 127.0.0.1\r
s=-\r
t=0 0\r
`};d.getDirection=function(t,e){let r=d.splitLines(t);for(let n=0;n<r.length;n++)switch(r[n]){case"a=sendrecv":case"a=sendonly":case"a=recvonly":case"a=inactive":return r[n].substring(2);default:}return e?d.getDirection(e):"sendrecv"};d.getKind=function(t){return d.splitLines(t)[0].split(" ")[0].substring(2)};d.isRejected=function(t){return t.split(" ",2)[1]==="0"};d.parseMLine=function(t){let r=d.splitLines(t)[0].substring(2).split(" ");return{kind:r[0],port:parseInt(r[1],10),protocol:r[2],fmt:r.slice(3).join(" ")}};d.parseOLine=function(t){let r=d.matchPrefix(t,"o=")[0].substring(2).split(" ");return{username:r[0],sessionId:r[1],sessionVersion:parseInt(r[2],10),netType:r[3],addressType:r[4],address:r[5]}};d.isValidSDP=function(t){if(typeof t!="string"||t.length===0)return!1;let e=d.splitLines(t);for(let r=0;r<e.length;r++)if(e[r].length<2||e[r].charAt(1)!=="=")return!1;return!0};typeof Zr=="object"&&(Zr.exports=d)});var Sr=class{constructor(){this.encoder=new TextEncoder,this._pieces=[],this._parts=[]}append_buffer(e){this.flush(),this._parts.push(e)}append(e){this._pieces.push(e)}flush(){if(this._pieces.length>0){let e=new Uint8Array(this._pieces);this._parts.push(e),this._pieces=[]}}toArrayBuffer(){let e=[];for(let r of this._parts)e.push(r);return fo(e).buffer}};function fo(t){let e=0;for(let i of t)e+=i.byteLength;let r=new Uint8Array(e),n=0;for(let i of t){let s=new Uint8Array(i.buffer,i.byteOffset,i.byteLength);r.set(s,n),n+=i.byteLength}return r}function _r(t){return new br(t).unpack()}function kr(t){let e=new xr,r=e.pack(t);return r instanceof Promise?r.then(()=>e.getBuffer()):e.getBuffer()}var br=class{constructor(e){this.index=0,this.dataBuffer=e,this.dataView=new Uint8Array(this.dataBuffer),this.length=this.dataBuffer.byteLength}unpack(){let e=this.unpack_uint8();if(e<128)return e;if((e^224)<32)return(e^224)-32;let r;if((r=e^160)<=15)return this.unpack_raw(r);if((r=e^176)<=15)return this.unpack_string(r);if((r=e^144)<=15)return this.unpack_array(r);if((r=e^128)<=15)return this.unpack_map(r);switch(e){case 192:return null;case 193:return;case 194:return!1;case 195:return!0;case 202:return this.unpack_float();case 203:return this.unpack_double();case 204:return this.unpack_uint8();case 205:return this.unpack_uint16();case 206:return this.unpack_uint32();case 207:return this.unpack_uint64();case 208:return this.unpack_int8();case 209:return this.unpack_int16();case 210:return this.unpack_int32();case 211:return this.unpack_int64();case 212:return;case 213:return;case 214:return;case 215:return;case 216:return r=this.unpack_uint16(),this.unpack_string(r);case 217:return r=this.unpack_uint32(),this.unpack_string(r);case 218:return r=this.unpack_uint16(),this.unpack_raw(r);case 219:return r=this.unpack_uint32(),this.unpack_raw(r);case 220:return r=this.unpack_uint16(),this.unpack_array(r);case 221:return r=this.unpack_uint32(),this.unpack_array(r);case 222:return r=this.unpack_uint16(),this.unpack_map(r);case 223:return r=this.unpack_uint32(),this.unpack_map(r)}}unpack_uint8(){let e=this.dataView[this.index]&255;return this.index++,e}unpack_uint16(){let e=this.read(2),r=(e[0]&255)*256+(e[1]&255);return this.index+=2,r}unpack_uint32(){let e=this.read(4),r=((e[0]*256+e[1])*256+e[2])*256+e[3];return this.index+=4,r}unpack_uint64(){let e=this.read(8),r=((((((e[0]*256+e[1])*256+e[2])*256+e[3])*256+e[4])*256+e[5])*256+e[6])*256+e[7];return this.index+=8,r}unpack_int8(){let e=this.unpack_uint8();return e<128?e:e-256}unpack_int16(){let e=this.unpack_uint16();return e<32768?e:e-65536}unpack_int32(){let e=this.unpack_uint32();return e<2**31?e:e-2**32}unpack_int64(){let e=this.unpack_uint64();return e<2**63?e:e-2**64}unpack_raw(e){if(this.length<this.index+e)throw new Error(`BinaryPackFailure: index is out of range ${this.index} ${e} ${this.length}`);let r=this.dataBuffer.slice(this.index,this.index+e);return this.index+=e,r}unpack_string(e){let r=this.read(e),n=0,i="",s,a;for(;n<e;)s=r[n],s<160?(a=s,n++):(s^192)<32?(a=(s&31)<<6|r[n+1]&63,n+=2):(s^224)<16?(a=(s&15)<<12|(r[n+1]&63)<<6|r[n+2]&63,n+=3):(a=(s&7)<<18|(r[n+1]&63)<<12|(r[n+2]&63)<<6|r[n+3]&63,n+=4),i+=String.fromCodePoint(a);return this.index+=e,i}unpack_array(e){let r=new Array(e);for(let n=0;n<e;n++)r[n]=this.unpack();return r}unpack_map(e){let r={};for(let n=0;n<e;n++){let i=this.unpack();r[i]=this.unpack()}return r}unpack_float(){let e=this.unpack_uint32(),r=e>>31,n=(e>>23&255)-127,i=e&8388607|8388608;return(r===0?1:-1)*i*2**(n-23)}unpack_double(){let e=this.unpack_uint32(),r=this.unpack_uint32(),n=e>>31,i=(e>>20&2047)-1023,a=(e&1048575|1048576)*2**(i-20)+r*2**(i-52);return(n===0?1:-1)*a}read(e){let r=this.index;if(r+e<=this.length)return this.dataView.subarray(r,r+e);throw new Error("BinaryPackFailure: read index out of range")}},xr=class{getBuffer(){return this._bufferBuilder.toArrayBuffer()}pack(e){if(typeof e=="string")this.pack_string(e);else if(typeof e=="number")Math.floor(e)===e?this.pack_integer(e):this.pack_double(e);else if(typeof e=="boolean")e===!0?this._bufferBuilder.append(195):e===!1&&this._bufferBuilder.append(194);else if(e===void 0)this._bufferBuilder.append(192);else if(typeof e=="object")if(e===null)this._bufferBuilder.append(192);else{let r=e.constructor;if(e instanceof Array){let n=this.pack_array(e);if(n instanceof Promise)return n.then(()=>this._bufferBuilder.flush())}else if(e instanceof ArrayBuffer)this.pack_bin(new Uint8Array(e));else if("BYTES_PER_ELEMENT"in e){let n=e;this.pack_bin(new Uint8Array(n.buffer,n.byteOffset,n.byteLength))}else if(e instanceof Date)this.pack_string(e.toString());else{if(e instanceof Blob)return e.arrayBuffer().then(n=>{this.pack_bin(new Uint8Array(n)),this._bufferBuilder.flush()});if(r==Object||r.toString().startsWith("class")){let n=this.pack_object(e);if(n instanceof Promise)return n.then(()=>this._bufferBuilder.flush())}else throw new Error(`Type "${r.toString()}" not yet supported`)}}else throw new Error(`Type "${typeof e}" not yet supported`);this._bufferBuilder.flush()}pack_bin(e){let r=e.length;if(r<=15)this.pack_uint8(160+r);else if(r<=65535)this._bufferBuilder.append(218),this.pack_uint16(r);else if(r<=4294967295)this._bufferBuilder.append(219),this.pack_uint32(r);else throw new Error("Invalid length");this._bufferBuilder.append_buffer(e)}pack_string(e){let r=this._textEncoder.encode(e),n=r.length;if(n<=15)this.pack_uint8(176+n);else if(n<=65535)this._bufferBuilder.append(216),this.pack_uint16(n);else if(n<=4294967295)this._bufferBuilder.append(217),this.pack_uint32(n);else throw new Error("Invalid length");this._bufferBuilder.append_buffer(r)}pack_array(e){let r=e.length;if(r<=15)this.pack_uint8(144+r);else if(r<=65535)this._bufferBuilder.append(220),this.pack_uint16(r);else if(r<=4294967295)this._bufferBuilder.append(221),this.pack_uint32(r);else throw new Error("Invalid length");let n=i=>{if(i<r){let s=this.pack(e[i]);return s instanceof Promise?s.then(()=>n(i+1)):n(i+1)}};return n(0)}pack_integer(e){if(e>=-32&&e<=127)this._bufferBuilder.append(e&255);else if(e>=0&&e<=255)this._bufferBuilder.append(204),this.pack_uint8(e);else if(e>=-128&&e<=127)this._bufferBuilder.append(208),this.pack_int8(e);else if(e>=0&&e<=65535)this._bufferBuilder.append(205),this.pack_uint16(e);else if(e>=-32768&&e<=32767)this._bufferBuilder.append(209),this.pack_int16(e);else if(e>=0&&e<=4294967295)this._bufferBuilder.append(206),this.pack_uint32(e);else if(e>=-2147483648&&e<=2147483647)this._bufferBuilder.append(210),this.pack_int32(e);else if(e>=-9223372036854776e3&&e<=9223372036854776e3)this._bufferBuilder.append(211),this.pack_int64(e);else if(e>=0&&e<=18446744073709552e3)this._bufferBuilder.append(207),this.pack_uint64(e);else throw new Error("Invalid integer")}pack_double(e){let r=0;e<0&&(r=1,e=-e);let n=Math.floor(Math.log(e)/Math.LN2),i=e/2**n-1,s=Math.floor(i*2**52),a=2**32,o=r<<31|n+1023<<20|s/a&1048575,c=s%a;this._bufferBuilder.append(203),this.pack_int32(o),this.pack_int32(c)}pack_object(e){let r=Object.keys(e),n=r.length;if(n<=15)this.pack_uint8(128+n);else if(n<=65535)this._bufferBuilder.append(222),this.pack_uint16(n);else if(n<=4294967295)this._bufferBuilder.append(223),this.pack_uint32(n);else throw new Error("Invalid length");let i=s=>{if(s<r.length){let a=r[s];if(e.hasOwnProperty(a)){this.pack(a);let o=this.pack(e[a]);if(o instanceof Promise)return o.then(()=>i(s+1))}return i(s+1)}};return i(0)}pack_uint8(e){this._bufferBuilder.append(e)}pack_uint16(e){this._bufferBuilder.append(e>>8),this._bufferBuilder.append(e&255)}pack_uint32(e){let r=e&4294967295;this._bufferBuilder.append((r&4278190080)>>>24),this._bufferBuilder.append((r&16711680)>>>16),this._bufferBuilder.append((r&65280)>>>8),this._bufferBuilder.append(r&255)}pack_uint64(e){let r=e/4294967296,n=e%2**32;this._bufferBuilder.append((r&4278190080)>>>24),this._bufferBuilder.append((r&16711680)>>>16),this._bufferBuilder.append((r&65280)>>>8),this._bufferBuilder.append(r&255),this._bufferBuilder.append((n&4278190080)>>>24),this._bufferBuilder.append((n&16711680)>>>16),this._bufferBuilder.append((n&65280)>>>8),this._bufferBuilder.append(n&255)}pack_int8(e){this._bufferBuilder.append(e&255)}pack_int16(e){this._bufferBuilder.append((e&65280)>>8),this._bufferBuilder.append(e&255)}pack_int32(e){this._bufferBuilder.append(e>>>24&255),this._bufferBuilder.append((e&16711680)>>>16),this._bufferBuilder.append((e&65280)>>>8),this._bufferBuilder.append(e&255)}pack_int64(e){let r=Math.floor(e/4294967296),n=e%2**32;this._bufferBuilder.append((r&4278190080)>>>24),this._bufferBuilder.append((r&16711680)>>>16),this._bufferBuilder.append((r&65280)>>>8),this._bufferBuilder.append(r&255),this._bufferBuilder.append((n&4278190080)>>>24),this._bufferBuilder.append((n&16711680)>>>16),this._bufferBuilder.append((n&65280)>>>8),this._bufferBuilder.append(n&255)}constructor(){this._bufferBuilder=new Sr,this._textEncoder=new TextEncoder}};var qn=!0,Hn=!0;function Ke(t,e,r){let n=t.match(e);return n&&n.length>=r&&parseFloat(n[r],10)}function me(t,e,r){if(!t.RTCPeerConnection)return;if(!Object.getOwnPropertyDescriptor(EventTarget.prototype,"addEventListener").writable){tt("Unable to polyfill events");return}let i=t.RTCPeerConnection.prototype,s=i.addEventListener;i.addEventListener=function(o,c){if(o!==e)return s.apply(this,arguments);let l=f=>{let u=r(f);u&&(c.handleEvent?c.handleEvent(u):c(u))};return this._eventMap=this._eventMap||{},this._eventMap[e]||(this._eventMap[e]=new Map),this._eventMap[e].set(c,l),s.apply(this,[o,l])};let a=i.removeEventListener;i.removeEventListener=function(o,c){if(o!==e||!this._eventMap||!this._eventMap[e])return a.apply(this,arguments);if(!this._eventMap[e].has(c))return a.apply(this,arguments);let l=this._eventMap[e].get(c);return this._eventMap[e].delete(c),this._eventMap[e].size===0&&delete this._eventMap[e],Object.keys(this._eventMap).length===0&&delete this._eventMap,a.apply(this,[o,l])},Object.defineProperty(i,"on"+e,{get(){return this["_on"+e]},set(o){this["_on"+e]&&(this.removeEventListener(e,this["_on"+e]),delete this["_on"+e]),o&&this.addEventListener(e,this["_on"+e]=o)},enumerable:!0,configurable:!0})}function Wn(t){return typeof t!="boolean"?new Error("Argument type: "+typeof t+". Please use a boolean."):(qn=t,t?"adapter.js logging disabled":"adapter.js logging enabled")}function Xn(t){return typeof t!="boolean"?new Error("Argument type: "+typeof t+". Please use a boolean."):(Hn=!t,"adapter.js deprecation warnings "+(t?"disabled":"enabled"))}function tt(){if(typeof window=="object"){if(qn)return;typeof console<"u"&&typeof console.log=="function"&&console.log.apply(console,arguments)}}function Ve(t,e){Hn&&console.warn(t+" is deprecated, please use "+e+" instead.")}function Zn(t){let e={browser:null,version:null};if(typeof t>"u"||!t.navigator||!t.navigator.userAgent)return e.browser="Not a browser.",e;let{navigator:r}=t;if(r.userAgentData&&r.userAgentData.brands){let n=r.userAgentData.brands.find(i=>i.brand==="Chromium");if(n){let i=parseInt(n.version,10);if(i>=90)return{browser:"chrome",version:i}}}if(r.mozGetUserMedia)e.browser="firefox",e.version=parseInt(Ke(r.userAgent,/Firefox\/(\d+)\./,1));else if(r.webkitGetUserMedia||t.isSecureContext===!1&&t.webkitRTCPeerConnection)e.browser="chrome",e.version=parseInt(Ke(r.userAgent,/Chrom(e|ium)\/(\d+)\./,2))||null;else if(t.RTCPeerConnection&&r.userAgent.match(/AppleWebKit\/(\d+)\./))e.browser="safari",e.version=parseInt(Ke(r.userAgent,/AppleWebKit\/(\d+)\./,1)),e.supportsUnifiedPlan=t.RTCRtpTransceiver&&"currentDirection"in t.RTCRtpTransceiver.prototype,e._safariVersion=Ke(r.userAgent,/Version\/(\d+(\.?\d+))/,1);else return e.browser="Not a supported browser.",e;return e}function Jn(t){return Object.prototype.toString.call(t)==="[object Object]"}function Tr(t){return Jn(t)?Object.keys(t).reduce(function(e,r){let n=Jn(t[r]),i=n?Tr(t[r]):t[r],s=n&&!Object.keys(i).length;return i===void 0||s?e:Object.assign(e,{[r]:i})},{}):t}function Er(t,e,r){!e||r.has(e.id)||(r.set(e.id,e),Object.keys(e).forEach(n=>{n.endsWith("Id")?Er(t,t.get(e[n]),r):n.endsWith("Ids")&&e[n].forEach(i=>{Er(t,t.get(i),r)})}))}function Rr(t,e,r){let n=r?"outbound-rtp":"inbound-rtp",i=new Map;if(e===null)return i;let s=[];return t.forEach(a=>{a.type==="track"&&a.trackIdentifier===e.id&&s.push(a)}),s.forEach(a=>{t.forEach(o=>{o.type===n&&o.trackId===a.id&&Er(t,o,i)})}),i}var Ot={};It(Ot,{fixNegotiationNeeded:()=>Mr,shimAddTrackRemoveTrack:()=>Dr,shimAddTrackRemoveTrackWithNative:()=>ei,shimGetSendersWithDtmf:()=>wr,shimGetUserMedia:()=>Dt,shimMediaStream:()=>Pr,shimOnTrack:()=>Ar,shimPeerConnection:()=>Mt,shimSenderReceiverGetStats:()=>Ir});var Qn=tt;function Dt(t,e){if(e.version>=64)return;let r=t&&t.navigator;if(!r.mediaDevices)return;let n=function(o){if(typeof o!="object"||o.mandatory||o.optional)return o;let c={};return Object.keys(o).forEach(l=>{if(l==="require"||l==="advanced"||l==="mediaSource")return;let f=typeof o[l]=="object"?o[l]:{ideal:o[l]};f.exact!==void 0&&typeof f.exact=="number"&&(f.min=f.max=f.exact);let u=function(p,y){return p?p+y.charAt(0).toUpperCase()+y.slice(1):y==="deviceId"?"sourceId":y};if(f.ideal!==void 0){c.optional=c.optional||[];let p={};typeof f.ideal=="number"?(p[u("min",l)]=f.ideal,c.optional.push(p),p={},p[u("max",l)]=f.ideal,c.optional.push(p)):(p[u("",l)]=f.ideal,c.optional.push(p))}f.exact!==void 0&&typeof f.exact!="number"?(c.mandatory=c.mandatory||{},c.mandatory[u("",l)]=f.exact):["min","max"].forEach(p=>{f[p]!==void 0&&(c.mandatory=c.mandatory||{},c.mandatory[u(p,l)]=f[p])})}),o.advanced&&(c.optional=(c.optional||[]).concat(o.advanced)),c},i=function(o,c){if(e.version>=61)return c(o);if(o=JSON.parse(JSON.stringify(o)),o&&typeof o.audio=="object"){let l=function(f,u,p){u in f&&!(p in f)&&(f[p]=f[u],delete f[u])};o=JSON.parse(JSON.stringify(o)),l(o.audio,"autoGainControl","googAutoGainControl"),l(o.audio,"noiseSuppression","googNoiseSuppression"),o.audio=n(o.audio)}if(o&&typeof o.video=="object"){let l=o.video.facingMode;l=l&&(typeof l=="object"?l:{ideal:l});let f=e.version<66;if(l&&(l.exact==="user"||l.exact==="environment"||l.ideal==="user"||l.ideal==="environment")&&!(r.mediaDevices.getSupportedConstraints&&r.mediaDevices.getSupportedConstraints().facingMode&&!f)){delete o.video.facingMode;let u;if(l.exact==="environment"||l.ideal==="environment"?u=["back","rear"]:(l.exact==="user"||l.ideal==="user")&&(u=["front"]),u)return r.mediaDevices.enumerateDevices().then(p=>{p=p.filter(x=>x.kind==="videoinput");let y=p.find(x=>u.some(_=>x.label.toLowerCase().includes(_)));return!y&&p.length&&u.includes("back")&&(y=p[p.length-1]),y&&(o.video.deviceId=l.exact?{exact:y.deviceId}:{ideal:y.deviceId}),o.video=n(o.video),Qn("chrome: "+JSON.stringify(o)),c(o)})}o.video=n(o.video)}return Qn("chrome: "+JSON.stringify(o)),c(o)},s=function(o){return e.version>=64?o:{name:{PermissionDeniedError:"NotAllowedError",PermissionDismissedError:"NotAllowedError",InvalidStateError:"NotAllowedError",DevicesNotFoundError:"NotFoundError",ConstraintNotSatisfiedError:"OverconstrainedError",TrackStartError:"NotReadableError",MediaDeviceFailedDueToShutdown:"NotAllowedError",MediaDeviceKillSwitchOn:"NotAllowedError",TabCaptureError:"AbortError",ScreenCaptureError:"AbortError",DeviceCaptureError:"AbortError"}[o.name]||o.name,message:o.message,constraint:o.constraint||o.constraintName,toString(){return this.name+(this.message&&": ")+this.message}}},a=function(o,c,l){i(o,f=>{r.webkitGetUserMedia(f,c,u=>{l&&l(s(u))})})};if(r.getUserMedia=a.bind(r),r.mediaDevices.getUserMedia){let o=r.mediaDevices.getUserMedia.bind(r.mediaDevices);r.mediaDevices.getUserMedia=function(c){return i(c,l=>o(l).then(f=>{if(l.audio&&!f.getAudioTracks().length||l.video&&!f.getVideoTracks().length)throw f.getTracks().forEach(u=>{u.stop()}),new DOMException("","NotFoundError");return f},f=>Promise.reject(s(f))))}}}function Pr(t){t.MediaStream=t.MediaStream||t.webkitMediaStream}function Ar(t,e){if(!(e.version>102))if(typeof t=="object"&&t.RTCPeerConnection&&!("ontrack"in t.RTCPeerConnection.prototype)){Object.defineProperty(t.RTCPeerConnection.prototype,"ontrack",{get(){return this._ontrack},set(n){this._ontrack&&this.removeEventListener("track",this._ontrack),this.addEventListener("track",this._ontrack=n)},enumerable:!0,configurable:!0});let r=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){return this._ontrackpoly||(this._ontrackpoly=i=>{i.stream.addEventListener("addtrack",s=>{let a;t.RTCPeerConnection.prototype.getReceivers?a=this.getReceivers().find(c=>c.track&&c.track.id===s.track.id):a={track:s.track};let o=new Event("track");o.track=s.track,o.receiver=a,o.transceiver={receiver:a},o.streams=[i.stream],this.dispatchEvent(o)}),i.stream.getTracks().forEach(s=>{let a;t.RTCPeerConnection.prototype.getReceivers?a=this.getReceivers().find(c=>c.track&&c.track.id===s.id):a={track:s};let o=new Event("track");o.track=s,o.receiver=a,o.transceiver={receiver:a},o.streams=[i.stream],this.dispatchEvent(o)})},this.addEventListener("addstream",this._ontrackpoly)),r.apply(this,arguments)}}else me(t,"track",r=>(r.transceiver||Object.defineProperty(r,"transceiver",{value:{receiver:r.receiver}}),r))}function wr(t){if(typeof t=="object"&&t.RTCPeerConnection&&!("getSenders"in t.RTCPeerConnection.prototype)&&"createDTMFSender"in t.RTCPeerConnection.prototype){let e=function(i,s){return{track:s,get dtmf(){return this._dtmf===void 0&&(s.kind==="audio"?this._dtmf=i.createDTMFSender(s):this._dtmf=null),this._dtmf},_pc:i}};if(!t.RTCPeerConnection.prototype.getSenders){t.RTCPeerConnection.prototype.getSenders=function(){return this._senders=this._senders||[],this._senders.slice()};let i=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addTrack=function(o,c){let l=i.apply(this,arguments);return l||(l=e(this,o),this._senders.push(l)),l};let s=t.RTCPeerConnection.prototype.removeTrack;t.RTCPeerConnection.prototype.removeTrack=function(o){s.apply(this,arguments);let c=this._senders.indexOf(o);c!==-1&&this._senders.splice(c,1)}}let r=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(s){this._senders=this._senders||[],r.apply(this,[s]),s.getTracks().forEach(a=>{this._senders.push(e(this,a))})};let n=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(s){this._senders=this._senders||[],n.apply(this,[s]),s.getTracks().forEach(a=>{let o=this._senders.find(c=>c.track===a);o&&this._senders.splice(this._senders.indexOf(o),1)})}}else if(typeof t=="object"&&t.RTCPeerConnection&&"getSenders"in t.RTCPeerConnection.prototype&&"createDTMFSender"in t.RTCPeerConnection.prototype&&t.RTCRtpSender&&!("dtmf"in t.RTCRtpSender.prototype)){let e=t.RTCPeerConnection.prototype.getSenders;t.RTCPeerConnection.prototype.getSenders=function(){let n=e.apply(this,[]);return n.forEach(i=>i._pc=this),n},Object.defineProperty(t.RTCRtpSender.prototype,"dtmf",{get(){return this._dtmf===void 0&&(this.track.kind==="audio"?this._dtmf=this._pc.createDTMFSender(this.track):this._dtmf=null),this._dtmf}})}}function Ir(t,e){if(e.version>=67||!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender&&t.RTCRtpReceiver))return;if(!("getStats"in t.RTCRtpSender.prototype)){let n=t.RTCPeerConnection.prototype.getSenders;n&&(t.RTCPeerConnection.prototype.getSenders=function(){let a=n.apply(this,[]);return a.forEach(o=>o._pc=this),a});let i=t.RTCPeerConnection.prototype.addTrack;i&&(t.RTCPeerConnection.prototype.addTrack=function(){let a=i.apply(this,arguments);return a._pc=this,a}),t.RTCRtpSender.prototype.getStats=function(){let a=this;return this._pc.getStats().then(o=>Rr(o,a.track,!0))}}if(!("getStats"in t.RTCRtpReceiver.prototype)){let n=t.RTCPeerConnection.prototype.getReceivers;n&&(t.RTCPeerConnection.prototype.getReceivers=function(){let s=n.apply(this,[]);return s.forEach(a=>a._pc=this),s}),me(t,"track",i=>(i.receiver._pc=i.srcElement,i)),t.RTCRtpReceiver.prototype.getStats=function(){let s=this;return this._pc.getStats().then(a=>Rr(a,s.track,!1))}}if(!("getStats"in t.RTCRtpSender.prototype&&"getStats"in t.RTCRtpReceiver.prototype))return;let r=t.RTCPeerConnection.prototype.getStats;t.RTCPeerConnection.prototype.getStats=function(){if(arguments.length>0&&arguments[0]instanceof t.MediaStreamTrack){let i=arguments[0],s,a,o;return this.getSenders().forEach(c=>{c.track===i&&(s?o=!0:s=c)}),this.getReceivers().forEach(c=>(c.track===i&&(a?o=!0:a=c),c.track===i)),o||s&&a?Promise.reject(new DOMException("There are more than one sender or receiver for the track.","InvalidAccessError")):s?s.getStats():a?a.getStats():Promise.reject(new DOMException("There is no sender or receiver for the track.","InvalidAccessError"))}return r.apply(this,arguments)}}function ei(t){t.RTCPeerConnection.prototype.getLocalStreams=function(){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},Object.keys(this._shimmedLocalStreams).map(a=>this._shimmedLocalStreams[a][0])};let e=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addTrack=function(a,o){if(!o)return e.apply(this,arguments);this._shimmedLocalStreams=this._shimmedLocalStreams||{};let c=e.apply(this,arguments);return this._shimmedLocalStreams[o.id]?this._shimmedLocalStreams[o.id].indexOf(c)===-1&&this._shimmedLocalStreams[o.id].push(c):this._shimmedLocalStreams[o.id]=[o,c],c};let r=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(a){this._shimmedLocalStreams=this._shimmedLocalStreams||{},a.getTracks().forEach(l=>{if(this.getSenders().find(u=>u.track===l))throw new DOMException("Track already exists.","InvalidAccessError")});let o=this.getSenders();r.apply(this,arguments);let c=this.getSenders().filter(l=>o.indexOf(l)===-1);this._shimmedLocalStreams[a.id]=[a].concat(c)};let n=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(a){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},delete this._shimmedLocalStreams[a.id],n.apply(this,arguments)};let i=t.RTCPeerConnection.prototype.removeTrack;t.RTCPeerConnection.prototype.removeTrack=function(a){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},a&&Object.keys(this._shimmedLocalStreams).forEach(o=>{let c=this._shimmedLocalStreams[o].indexOf(a);c!==-1&&this._shimmedLocalStreams[o].splice(c,1),this._shimmedLocalStreams[o].length===1&&delete this._shimmedLocalStreams[o]}),i.apply(this,arguments)}}function Dr(t,e){if(!t.RTCPeerConnection)return;if(t.RTCPeerConnection.prototype.addTrack&&e.version>=65)return ei(t);let r=t.RTCPeerConnection.prototype.getLocalStreams;t.RTCPeerConnection.prototype.getLocalStreams=function(){let f=r.apply(this);return this._reverseStreams=this._reverseStreams||{},f.map(u=>this._reverseStreams[u.id])};let n=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(f){if(this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},f.getTracks().forEach(u=>{if(this.getSenders().find(y=>y.track===u))throw new DOMException("Track already exists.","InvalidAccessError")}),!this._reverseStreams[f.id]){let u=new t.MediaStream(f.getTracks());this._streams[f.id]=u,this._reverseStreams[u.id]=f,f=u}n.apply(this,[f])};let i=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(f){this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},i.apply(this,[this._streams[f.id]||f]),delete this._reverseStreams[this._streams[f.id]?this._streams[f.id].id:f.id],delete this._streams[f.id]},t.RTCPeerConnection.prototype.addTrack=function(f,u){if(this.signalingState==="closed")throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");let p=[].slice.call(arguments,1);if(p.length!==1||!p[0].getTracks().find(_=>_===f))throw new DOMException("The adapter.js addTrack polyfill only supports a single  stream which is associated with the specified track.","NotSupportedError");if(this.getSenders().find(_=>_.track===f))throw new DOMException("Track already exists.","InvalidAccessError");this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{};let x=this._streams[u.id];if(x)x.addTrack(f),Promise.resolve().then(()=>{this.dispatchEvent(new Event("negotiationneeded"))});else{let _=new t.MediaStream([f]);this._streams[u.id]=_,this._reverseStreams[_.id]=u,this.addStream(_)}return this.getSenders().find(_=>_.track===f)};function s(l,f){let u=f.sdp;return Object.keys(l._reverseStreams||[]).forEach(p=>{let y=l._reverseStreams[p],x=l._streams[y.id];u=u.replace(new RegExp(x.id,"g"),y.id)}),new RTCSessionDescription({type:f.type,sdp:u})}function a(l,f){let u=f.sdp;return Object.keys(l._reverseStreams||[]).forEach(p=>{let y=l._reverseStreams[p],x=l._streams[y.id];u=u.replace(new RegExp(y.id,"g"),x.id)}),new RTCSessionDescription({type:f.type,sdp:u})}["createOffer","createAnswer"].forEach(function(l){let f=t.RTCPeerConnection.prototype[l],u={[l](){let p=arguments;return arguments.length&&typeof arguments[0]=="function"?f.apply(this,[x=>{let _=s(this,x);p[0].apply(null,[_])},x=>{p[1]&&p[1].apply(null,x)},arguments[2]]):f.apply(this,arguments).then(x=>s(this,x))}};t.RTCPeerConnection.prototype[l]=u[l]});let o=t.RTCPeerConnection.prototype.setLocalDescription;t.RTCPeerConnection.prototype.setLocalDescription=function(){return!arguments.length||!arguments[0].type?o.apply(this,arguments):(arguments[0]=a(this,arguments[0]),o.apply(this,arguments))};let c=Object.getOwnPropertyDescriptor(t.RTCPeerConnection.prototype,"localDescription");Object.defineProperty(t.RTCPeerConnection.prototype,"localDescription",{get(){let l=c.get.apply(this);return l.type===""?l:s(this,l)}}),t.RTCPeerConnection.prototype.removeTrack=function(f){if(this.signalingState==="closed")throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");if(!f._pc)throw new DOMException("Argument 1 of RTCPeerConnection.removeTrack does not implement interface RTCRtpSender.","TypeError");if(!(f._pc===this))throw new DOMException("Sender was not created by this connection.","InvalidAccessError");this._streams=this._streams||{};let p;Object.keys(this._streams).forEach(y=>{this._streams[y].getTracks().find(_=>f.track===_)&&(p=this._streams[y])}),p&&(p.getTracks().length===1?this.removeStream(this._reverseStreams[p.id]):p.removeTrack(f.track),this.dispatchEvent(new Event("negotiationneeded")))}}function Mt(t,e){!t.RTCPeerConnection&&t.webkitRTCPeerConnection&&(t.RTCPeerConnection=t.webkitRTCPeerConnection),t.RTCPeerConnection&&e.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(r){let n=t.RTCPeerConnection.prototype[r],i={[r](){return arguments[0]=new(r==="addIceCandidate"?t.RTCIceCandidate:t.RTCSessionDescription)(arguments[0]),n.apply(this,arguments)}};t.RTCPeerConnection.prototype[r]=i[r]})}function Mr(t,e){e.version>102||me(t,"negotiationneeded",r=>{let n=r.target;if(!((e.version<72||n.getConfiguration&&n.getConfiguration().sdpSemantics==="plan-b")&&n.signalingState!=="stable"))return r})}var Nt={};It(Nt,{shimAddTransceiver:()=>jr,shimCreateAnswer:()=>Gr,shimCreateOffer:()=>$r,shimGetDisplayMedia:()=>ti,shimGetParameters:()=>Fr,shimGetStats:()=>Lr,shimGetUserMedia:()=>Lt,shimOnTrack:()=>Or,shimPeerConnection:()=>Bt,shimRTCDataChannel:()=>Ur,shimReceiverGetStats:()=>Nr,shimRemoveStream:()=>zr,shimSenderGetStats:()=>Br});function Lt(t,e){let r=t&&t.navigator;if(!r.mediaDevices)return;let n=t&&t.MediaStreamTrack;if(r.getUserMedia=function(i,s,a){Ve("navigator.getUserMedia","navigator.mediaDevices.getUserMedia"),r.mediaDevices.getUserMedia(i).then(s,a)},!(e.version>55&&"autoGainControl"in r.mediaDevices.getSupportedConstraints())){let i=function(a,o,c){o in a&&!(c in a)&&(a[c]=a[o],delete a[o])},s=r.mediaDevices.getUserMedia.bind(r.mediaDevices);if(r.mediaDevices.getUserMedia=function(a){return typeof a=="object"&&typeof a.audio=="object"&&(a=JSON.parse(JSON.stringify(a)),i(a.audio,"autoGainControl","mozAutoGainControl"),i(a.audio,"noiseSuppression","mozNoiseSuppression")),s(a)},n&&n.prototype.getSettings){let a=n.prototype.getSettings;n.prototype.getSettings=function(){let o=a.apply(this,arguments);return i(o,"mozAutoGainControl","autoGainControl"),i(o,"mozNoiseSuppression","noiseSuppression"),o}}if(n&&n.prototype.applyConstraints){let a=n.prototype.applyConstraints;n.prototype.applyConstraints=function(o){return this.kind==="audio"&&typeof o=="object"&&(o=JSON.parse(JSON.stringify(o)),i(o,"autoGainControl","mozAutoGainControl"),i(o,"noiseSuppression","mozNoiseSuppression")),a.apply(this,[o])}}}}function ti(t,e){t.navigator.mediaDevices&&(t.navigator.mediaDevices&&"getDisplayMedia"in t.navigator.mediaDevices||(t.navigator.mediaDevices.getDisplayMedia=function(n){if(!(n&&n.video)){let i=new DOMException("getDisplayMedia without video constraints is undefined");return i.name="NotFoundError",i.code=8,Promise.reject(i)}return n.video===!0?n.video={mediaSource:e}:n.video.mediaSource=e,t.navigator.mediaDevices.getUserMedia(n)}))}function Or(t){typeof t=="object"&&t.RTCTrackEvent&&"receiver"in t.RTCTrackEvent.prototype&&!("transceiver"in t.RTCTrackEvent.prototype)&&Object.defineProperty(t.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function Bt(t,e){typeof t!="object"||!(t.RTCPeerConnection||t.mozRTCPeerConnection)||(!t.RTCPeerConnection&&t.mozRTCPeerConnection&&(t.RTCPeerConnection=t.mozRTCPeerConnection),e.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(r){let n=t.RTCPeerConnection.prototype[r],i={[r](){return arguments[0]=new(r==="addIceCandidate"?t.RTCIceCandidate:t.RTCSessionDescription)(arguments[0]),n.apply(this,arguments)}};t.RTCPeerConnection.prototype[r]=i[r]}))}function Lr(t,e){if(typeof t!="object"||!(t.RTCPeerConnection||t.mozRTCPeerConnection)||e.version>=151)return;let r={inboundrtp:"inbound-rtp",outboundrtp:"outbound-rtp",candidatepair:"candidate-pair",localcandidate:"local-candidate",remotecandidate:"remote-candidate"},n=t.RTCPeerConnection.prototype.getStats;t.RTCPeerConnection.prototype.getStats=function(){let[s,a,o]=arguments;return this.signalingState==="closed"?Promise.resolve(new Map):n.apply(this,[s||null]).then(c=>{if(e.version<53&&!a)try{c.forEach(l=>{l.type=r[l.type]||l.type})}catch(l){if(l.name!=="TypeError")throw l;c.forEach((f,u)=>{c.set(u,Object.assign({},f,{type:r[f.type]||f.type}))})}return c}).then(a,o)}}function Br(t){if(!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender)||t.RTCRtpSender&&"getStats"in t.RTCRtpSender.prototype)return;let e=t.RTCPeerConnection.prototype.getSenders;e&&(t.RTCPeerConnection.prototype.getSenders=function(){let i=e.apply(this,[]);return i.forEach(s=>s._pc=this),i});let r=t.RTCPeerConnection.prototype.addTrack;r&&(t.RTCPeerConnection.prototype.addTrack=function(){let i=r.apply(this,arguments);return i._pc=this,i}),t.RTCRtpSender.prototype.getStats=function(){return this.track?this._pc.getStats(this.track):Promise.resolve(new Map)}}function Nr(t){if(!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender)||t.RTCRtpSender&&"getStats"in t.RTCRtpReceiver.prototype)return;let e=t.RTCPeerConnection.prototype.getReceivers;e&&(t.RTCPeerConnection.prototype.getReceivers=function(){let n=e.apply(this,[]);return n.forEach(i=>i._pc=this),n}),me(t,"track",r=>(r.receiver._pc=r.srcElement,r)),t.RTCRtpReceiver.prototype.getStats=function(){return this._pc.getStats(this.track)}}function zr(t){!t.RTCPeerConnection||"removeStream"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.removeStream=function(r){Ve("removeStream","removeTrack"),this.getSenders().forEach(n=>{n.track&&r.getTracks().includes(n.track)&&this.removeTrack(n)})})}function Ur(t){t.DataChannel&&!t.RTCDataChannel&&(t.RTCDataChannel=t.DataChannel)}function jr(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let r=t.RTCPeerConnection.prototype.addTransceiver;r&&(t.RTCPeerConnection.prototype.addTransceiver=function(){this.setParametersPromises=[];let i=arguments[1]&&arguments[1].sendEncodings;i===void 0&&(i=[]),i=[...i];let s=i.length>0;s&&i.forEach(o=>{if("rid"in o&&!/^[a-z0-9]{0,16}$/i.test(o.rid))throw new TypeError("Invalid RID value provided.");if("scaleResolutionDownBy"in o&&!(parseFloat(o.scaleResolutionDownBy)>=1))throw new RangeError("scale_resolution_down_by must be >= 1.0");if("maxFramerate"in o&&!(parseFloat(o.maxFramerate)>=0))throw new RangeError("max_framerate must be >= 0.0")});let a=r.apply(this,arguments);if(s){let{sender:o}=a,c=o.getParameters();(!("encodings"in c)||c.encodings.length===1&&Object.keys(c.encodings[0]).length===0)&&(c.encodings=i,o.sendEncodings=i,this.setParametersPromises.push(o.setParameters(c).then(()=>{delete o.sendEncodings}).catch(()=>{delete o.sendEncodings})))}return a})}function Fr(t,e){if(!(typeof t=="object"&&t.RTCRtpSender)||e.version>=110)return;let r=t.RTCRtpSender.prototype.getParameters;r&&(t.RTCRtpSender.prototype.getParameters=function(){let i=r.apply(this,arguments);return"encodings"in i||(i.encodings=[].concat(this.sendEncodings||[{}])),i})}function $r(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let r=t.RTCPeerConnection.prototype.createOffer;t.RTCPeerConnection.prototype.createOffer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>r.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):r.apply(this,arguments)}}function Gr(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let r=t.RTCPeerConnection.prototype.createAnswer;t.RTCPeerConnection.prototype.createAnswer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>r.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):r.apply(this,arguments)}}var zt={};It(zt,{shimAudioContext:()=>Xr,shimCallbacksAPI:()=>Yr,shimConstraints:()=>ri,shimCreateOfferLegacy:()=>Wr,shimGetUserMedia:()=>Jr,shimLocalStreamsAPI:()=>Kr,shimRTCIceServerUrls:()=>qr,shimRemoteStreamsAPI:()=>Vr,shimTrackEventTransceiver:()=>Hr});function Kr(t){if(!(typeof t!="object"||!t.RTCPeerConnection)){if("getLocalStreams"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.getLocalStreams=function(){return this._localStreams||(this._localStreams=[]),this._localStreams}),!("addStream"in t.RTCPeerConnection.prototype)){let e=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addStream=function(n){this._localStreams||(this._localStreams=[]),this._localStreams.includes(n)||this._localStreams.push(n),n.getAudioTracks().forEach(i=>e.call(this,i,n)),n.getVideoTracks().forEach(i=>e.call(this,i,n))},t.RTCPeerConnection.prototype.addTrack=function(n,...i){return i&&i.forEach(s=>{this._localStreams?this._localStreams.includes(s)||this._localStreams.push(s):this._localStreams=[s]}),e.apply(this,arguments)}}"removeStream"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.removeStream=function(r){this._localStreams||(this._localStreams=[]);let n=this._localStreams.indexOf(r);if(n===-1)return;this._localStreams.splice(n,1);let i=r.getTracks();this.getSenders().forEach(s=>{i.includes(s.track)&&this.removeTrack(s)})})}}function Vr(t){if(!(typeof t!="object"||!t.RTCPeerConnection)&&("getRemoteStreams"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.getRemoteStreams=function(){return this._remoteStreams?this._remoteStreams:[]}),!("onaddstream"in t.RTCPeerConnection.prototype))){Object.defineProperty(t.RTCPeerConnection.prototype,"onaddstream",{get(){return this._onaddstream},set(r){this._onaddstream&&(this.removeEventListener("addstream",this._onaddstream),this.removeEventListener("track",this._onaddstreampoly)),this.addEventListener("addstream",this._onaddstream=r),this.addEventListener("track",this._onaddstreampoly=n=>{n.streams.forEach(i=>{if(this._remoteStreams||(this._remoteStreams=[]),this._remoteStreams.includes(i))return;this._remoteStreams.push(i);let s=new Event("addstream");s.stream=i,this.dispatchEvent(s)})})}});let e=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){let n=this;return this._onaddstreampoly||this.addEventListener("track",this._onaddstreampoly=function(i){i.streams.forEach(s=>{if(n._remoteStreams||(n._remoteStreams=[]),n._remoteStreams.indexOf(s)>=0)return;n._remoteStreams.push(s);let a=new Event("addstream");a.stream=s,n.dispatchEvent(a)})}),e.apply(n,arguments)}}}function Yr(t){if(typeof t!="object"||!t.RTCPeerConnection)return;let e=t.RTCPeerConnection.prototype,r=e.createOffer,n=e.createAnswer,i=e.setLocalDescription,s=e.setRemoteDescription,a=e.addIceCandidate;e.createOffer=function(l,f){let u=arguments.length>=2?arguments[2]:arguments[0],p=r.apply(this,[u]);return f?(p.then(l,f),Promise.resolve()):p},e.createAnswer=function(l,f){let u=arguments.length>=2?arguments[2]:arguments[0],p=n.apply(this,[u]);return f?(p.then(l,f),Promise.resolve()):p};let o=function(c,l,f){let u=i.apply(this,[c]);return f?(u.then(l,f),Promise.resolve()):u};e.setLocalDescription=o,o=function(c,l,f){let u=s.apply(this,[c]);return f?(u.then(l,f),Promise.resolve()):u},e.setRemoteDescription=o,o=function(c,l,f){let u=a.apply(this,[c]);return f?(u.then(l,f),Promise.resolve()):u},e.addIceCandidate=o}function Jr(t){let e=t&&t.navigator;if(e.mediaDevices&&e.mediaDevices.getUserMedia){let r=e.mediaDevices,n=r.getUserMedia.bind(r);e.mediaDevices.getUserMedia=i=>n(ri(i))}!e.getUserMedia&&e.mediaDevices&&e.mediaDevices.getUserMedia&&(e.getUserMedia=function(n,i,s){e.mediaDevices.getUserMedia(n).then(i,s)}.bind(e))}function ri(t){return t&&t.video!==void 0?Object.assign({},t,{video:Tr(t.video)}):t}function qr(t){if(!t.RTCPeerConnection)return;let e=t.RTCPeerConnection;t.RTCPeerConnection=function(n,i){if(n&&n.iceServers){let s=[];for(let a=0;a<n.iceServers.length;a++){let o=n.iceServers[a];o.urls===void 0&&o.url?(Ve("RTCIceServer.url","RTCIceServer.urls"),o=JSON.parse(JSON.stringify(o)),o.urls=o.url,delete o.url,s.push(o)):s.push(n.iceServers[a])}n.iceServers=s}return new e(n,i)},t.RTCPeerConnection.prototype=e.prototype,"generateCertificate"in e&&Object.defineProperty(t.RTCPeerConnection,"generateCertificate",{get(){return e.generateCertificate}})}function Hr(t){typeof t=="object"&&t.RTCTrackEvent&&"receiver"in t.RTCTrackEvent.prototype&&!("transceiver"in t.RTCTrackEvent.prototype)&&Object.defineProperty(t.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function Wr(t){let e=t.RTCPeerConnection.prototype.createOffer;t.RTCPeerConnection.prototype.createOffer=function(n){if(n){typeof n.offerToReceiveAudio<"u"&&(n.offerToReceiveAudio=!!n.offerToReceiveAudio);let i=this.getTransceivers().find(a=>a.receiver.track.kind==="audio");n.offerToReceiveAudio===!1&&i?i.direction==="sendrecv"?i.setDirection?i.setDirection("sendonly"):i.direction="sendonly":i.direction==="recvonly"&&(i.setDirection?i.setDirection("inactive"):i.direction="inactive"):n.offerToReceiveAudio===!0&&!i&&this.addTransceiver("audio",{direction:"recvonly"}),typeof n.offerToReceiveVideo<"u"&&(n.offerToReceiveVideo=!!n.offerToReceiveVideo);let s=this.getTransceivers().find(a=>a.receiver.track.kind==="video");n.offerToReceiveVideo===!1&&s?s.direction==="sendrecv"?s.setDirection?s.setDirection("sendonly"):s.direction="sendonly":s.direction==="recvonly"&&(s.setDirection?s.setDirection("inactive"):s.direction="inactive"):n.offerToReceiveVideo===!0&&!s&&this.addTransceiver("video",{direction:"recvonly"})}return e.apply(this,arguments)}}function Xr(t){typeof t!="object"||t.AudioContext||(t.AudioContext=t.webkitAudioContext)}var en={};It(en,{removeExtmapAllowMixed:()=>Ft,shimAddIceCandidateNullOrEmpty:()=>ot,shimConnectionState:()=>jt,shimMaxMessageSize:()=>nt,shimParameterlessSetLocalDescription:()=>st,shimRTCIceCandidate:()=>rt,shimRTCIceCandidateRelayProtocol:()=>Ut,shimSendThrowTypeError:()=>it});var Ye=Yn(Qr());function rt(t){if(!t.RTCIceCandidate||t.RTCIceCandidate&&"foundation"in t.RTCIceCandidate.prototype)return;let e=t.RTCIceCandidate;t.RTCIceCandidate=function(n){if(typeof n=="object"&&n.candidate&&n.candidate.indexOf("a=")===0&&(n=JSON.parse(JSON.stringify(n)),n.candidate=n.candidate.substring(2)),n.candidate&&n.candidate.length){let i=new e(n),s=Ye.default.parseCandidate(n.candidate);for(let a in s)a in i||Object.defineProperty(i,a,{value:s[a]});return i.toJSON=function(){return{candidate:i.candidate,sdpMid:i.sdpMid,sdpMLineIndex:i.sdpMLineIndex,usernameFragment:i.usernameFragment}},i}return new e(n)},t.RTCIceCandidate.prototype=e.prototype,me(t,"icecandidate",r=>(r.candidate&&Object.defineProperty(r,"candidate",{value:new t.RTCIceCandidate(r.candidate),writable:"false"}),r))}function Ut(t){!t.RTCIceCandidate||t.RTCIceCandidate&&"relayProtocol"in t.RTCIceCandidate.prototype||me(t,"icecandidate",e=>{if(e.candidate){let r=Ye.default.parseCandidate(e.candidate.candidate);r.type==="relay"&&(e.candidate.relayProtocol={0:"tls",1:"tcp",2:"udp"}[r.priority>>24])}return e})}function nt(t,e){if(!t.RTCPeerConnection||e.browser==="chrome"&&e.version>102||e.browser==="firefox"&&e.version>=113)return;"sctp"in t.RTCPeerConnection.prototype||Object.defineProperty(t.RTCPeerConnection.prototype,"sctp",{get(){return typeof this._sctp>"u"?null:this._sctp}});let r=function(o){if(!o||!o.sdp)return!1;let c=Ye.default.splitSections(o.sdp);return c.shift(),c.some(l=>{let f=Ye.default.parseMLine(l);return f&&f.kind==="application"&&f.protocol.indexOf("SCTP")!==-1})},n=function(o){let c=o.sdp.match(/mozilla...THIS_IS_SDPARTA-(\d+)/);if(c===null||c.length<2)return-1;let l=parseInt(c[1],10);return l!==l?-1:l},i=function(o){let c=65536;return e.browser==="firefox"&&(e.version<57?o===-1?c=16384:c=2147483637:e.version<60?c=e.version===57?65535:65536:c=2147483637),c},s=function(o,c){let l=65536;e.browser==="firefox"&&e.version===57&&(l=65535);let f=Ye.default.matchPrefix(o.sdp,"a=max-message-size:");return f.length>0?l=parseInt(f[0].substring(19),10):e.browser==="firefox"&&c!==-1&&(l=2147483637),l},a=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){if(this._sctp=null,e.browser==="chrome"&&e.version>=76){let{sdpSemantics:c}=this.getConfiguration();c==="plan-b"&&Object.defineProperty(this,"sctp",{get(){return typeof this._sctp>"u"?null:this._sctp},enumerable:!0,configurable:!0})}if(r(arguments[0])){let c=n(arguments[0]),l=i(c),f=s(arguments[0],c),u;l===0&&f===0?u=Number.POSITIVE_INFINITY:l===0||f===0?u=Math.max(l,f):u=Math.min(l,f);let p={};Object.defineProperty(p,"maxMessageSize",{get(){return u}}),this._sctp=p}return a.apply(this,arguments)}}function it(t,e){if(!(t.RTCPeerConnection&&"createDataChannel"in t.RTCPeerConnection.prototype)||e.browser==="chrome"&&e.version>=149||e.browser==="firefox"&&e.version>60)return;function r(i,s){let a=i.send;i.send=function(){let c=arguments[0],l=c.length||c.size||c.byteLength;if(i.readyState==="open"&&s.sctp&&l>s.sctp.maxMessageSize)throw new TypeError("Message too large (can send a maximum of "+s.sctp.maxMessageSize+" bytes)");return a.apply(i,arguments)}}let n=t.RTCPeerConnection.prototype.createDataChannel;t.RTCPeerConnection.prototype.createDataChannel=function(){let s=n.apply(this,arguments);return r(s,this),s},me(t,"datachannel",i=>(r(i.channel,i.target),i))}function jt(t){if(!t.RTCPeerConnection||"connectionState"in t.RTCPeerConnection.prototype)return;let e=t.RTCPeerConnection.prototype;Object.defineProperty(e,"connectionState",{get(){return{completed:"connected",checking:"connecting"}[this.iceConnectionState]||this.iceConnectionState},enumerable:!0,configurable:!0}),Object.defineProperty(e,"onconnectionstatechange",{get(){return this._onconnectionstatechange||null},set(r){this._onconnectionstatechange&&(this.removeEventListener("connectionstatechange",this._onconnectionstatechange),delete this._onconnectionstatechange),r&&this.addEventListener("connectionstatechange",this._onconnectionstatechange=r)},enumerable:!0,configurable:!0}),["setLocalDescription","setRemoteDescription"].forEach(r=>{let n=e[r];e[r]=function(){return this._connectionstatechangepoly||(this._connectionstatechangepoly=i=>{let s=i.target;if(s._lastConnectionState!==s.connectionState){s._lastConnectionState=s.connectionState;let a=new Event("connectionstatechange",i);s.dispatchEvent(a)}return i},this.addEventListener("iceconnectionstatechange",this._connectionstatechangepoly)),n.apply(this,arguments)}})}function Ft(t,e){if(!t.RTCPeerConnection||e.browser==="chrome"&&e.version>=71||e.browser==="safari"&&e._safariVersion>=13.1)return;let r=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(i){if(i&&i.sdp&&i.sdp.indexOf(`
a=extmap-allow-mixed`)!==-1){let s=i.sdp.split(`
`).filter(a=>a.trim()!=="a=extmap-allow-mixed").join(`
`);t.RTCSessionDescription&&i instanceof t.RTCSessionDescription?arguments[0]=new t.RTCSessionDescription({type:i.type,sdp:s}):i.sdp=s}return r.apply(this,arguments)}}function ot(t,e){if(!(t.RTCPeerConnection&&t.RTCPeerConnection.prototype))return;let r=t.RTCPeerConnection.prototype.addIceCandidate;!r||r.length===0||(t.RTCPeerConnection.prototype.addIceCandidate=function(){return arguments[0]?(e.browser==="chrome"&&e.version<78||e.browser==="firefox"&&e.version<68||e.browser==="safari")&&arguments[0]&&arguments[0].candidate===""?Promise.resolve():r.apply(this,arguments):(arguments[1]&&arguments[1].apply(null),Promise.resolve())})}function st(t,e){if(!(t.RTCPeerConnection&&t.RTCPeerConnection.prototype))return;let r=t.RTCPeerConnection.prototype.setLocalDescription;!r||r.length===0||(t.RTCPeerConnection.prototype.setLocalDescription=function(){let i=arguments[0]||{};if(typeof i!="object"||i.type&&i.sdp)return r.apply(this,arguments);if(i={type:i.type,sdp:i.sdp},!i.type)switch(this.signalingState){case"stable":case"have-local-offer":case"have-remote-pranswer":i.type="offer";break;default:i.type="answer";break}return i.sdp||i.type!=="offer"&&i.type!=="answer"?r.apply(this,[i]):(i.type==="offer"?this.createOffer:this.createAnswer).apply(this).then(a=>r.apply(this,[a]))})}var uo=Yn(Qr());function ni({window:t}={},e={shimChrome:!0,shimFirefox:!0,shimSafari:!0}){let r=tt,n=Zn(t),i={browserDetails:n,commonShim:en,extractVersion:Ke,disableLog:Wn,disableWarnings:Xn,sdp:uo};switch(n.browser){case"chrome":if(!Ot||!Mt||!e.shimChrome)return r("Chrome shim is not included in this adapter release."),i;if(n.version===null)return r("Chrome shim can not determine version, not shimming."),i;r("adapter.js shimming chrome."),i.browserShim=Ot,ot(t,n),st(t,n),Dt(t,n),Pr(t,n),Mt(t,n),Ar(t,n),Dr(t,n),wr(t,n),Ir(t,n),Mr(t,n),rt(t,n),Ut(t,n),jt(t,n),nt(t,n),it(t,n),Ft(t,n);break;case"firefox":if(!Nt||!Bt||!e.shimFirefox)return r("Firefox shim is not included in this adapter release."),i;r("adapter.js shimming firefox."),i.browserShim=Nt,ot(t,n),st(t,n),Lt(t,n),Bt(t,n),Lr(t,n),Or(t,n),zr(t,n),Br(t,n),Nr(t,n),Ur(t,n),jr(t,n),Fr(t,n),$r(t,n),Gr(t,n),rt(t,n),jt(t,n),nt(t,n),it(t,n);break;case"safari":if(!zt||!e.shimSafari)return r("Safari shim is not included in this adapter release."),i;r("adapter.js shimming safari."),i.browserShim=zt,ot(t,n),st(t,n),qr(t,n),Wr(t,n),Yr(t,n),Kr(t,n),Vr(t,n),Hr(t,n),Jr(t,n),Xr(t,n),rt(t,n),Ut(t,n),nt(t,n),it(t,n),Ft(t,n);break;default:r("Unsupported browser!");break}return i}var ho=ni({window:typeof window>"u"?void 0:window}),tn=ho;function we(t,e,r,n){Object.defineProperty(t,e,{get:r,set:n,enumerable:!0,configurable:!0})}var Gt=class{constructor(){this.chunkedMTU=16300,this._dataCount=1,this.chunk=e=>{let r=[],n=e.byteLength,i=Math.ceil(n/this.chunkedMTU),s=0,a=0;for(;a<n;){let o=Math.min(n,a+this.chunkedMTU),c=e.slice(a,o),l={__peerData:this._dataCount,n:s,data:c,total:i};r.push(l),a=o,s++}return this._dataCount++,r}}};function po(t){let e=0;for(let i of t)e+=i.byteLength;let r=new Uint8Array(e),n=0;for(let i of t)r.set(i,n),n+=i.byteLength;return r}var rn=tn.default||tn,at=new class{isWebRTCSupported(){return typeof RTCPeerConnection<"u"}isBrowserSupported(){let t=this.getBrowser(),e=this.getVersion();return this.supportedBrowsers.includes(t)?t==="chrome"?e>=this.minChromeVersion:t==="firefox"?e>=this.minFirefoxVersion:t==="safari"?!this.isIOS&&e>=this.minSafariVersion:!1:!1}getBrowser(){return rn.browserDetails.browser}getVersion(){return rn.browserDetails.version||0}isUnifiedPlanSupported(){let t=this.getBrowser(),e=rn.browserDetails.version||0;if(t==="chrome"&&e<this.minChromeVersion)return!1;if(t==="firefox"&&e>=this.minFirefoxVersion)return!0;if(!window.RTCRtpTransceiver||!("currentDirection"in RTCRtpTransceiver.prototype))return!1;let r,n=!1;try{r=new RTCPeerConnection,r.addTransceiver("audio"),n=!0}catch{}finally{r&&r.close()}return n}toString(){return`Supports:
    browser:${this.getBrowser()}
    version:${this.getVersion()}
    isIOS:${this.isIOS}
    isWebRTCSupported:${this.isWebRTCSupported()}
    isBrowserSupported:${this.isBrowserSupported()}
    isUnifiedPlanSupported:${this.isUnifiedPlanSupported()}`}constructor(){this.isIOS=typeof navigator<"u"?["iPad","iPhone","iPod"].includes(navigator.platform):!1,this.supportedBrowsers=["firefox","chrome","safari"],this.minFirefoxVersion=59,this.minChromeVersion=72,this.minSafariVersion=605}},mo=t=>!t||/^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/.test(t),oi=()=>Math.random().toString(36).slice(2),ii={iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:["turn:eu-0.turn.peerjs.com:3478","turn:us-0.turn.peerjs.com:3478"],username:"peerjs",credential:"peerjsp"}],sdpSemantics:"unified-plan"},nn=class extends Gt{noop(){}blobToArrayBuffer(e,r){let n=new FileReader;return n.onload=function(i){i.target&&r(i.target.result)},n.readAsArrayBuffer(e),n}binaryStringToArrayBuffer(e){let r=new Uint8Array(e.length);for(let n=0;n<e.length;n++)r[n]=e.charCodeAt(n)&255;return r.buffer}isSecure(){return location.protocol==="https:"}constructor(...e){super(...e),this.CLOUD_HOST="0.peerjs.com",this.CLOUD_PORT=443,this.chunkedBrowsers={Chrome:1,chrome:1},this.defaultConfig=ii,this.browser=at.getBrowser(),this.browserVersion=at.getVersion(),this.pack=kr,this.unpack=_r,this.supports=(function(){let r={browser:at.isBrowserSupported(),webRTC:at.isWebRTCSupported(),audioVideo:!1,data:!1,binaryBlob:!1,reliable:!1};if(!r.webRTC)return r;let n;try{n=new RTCPeerConnection(ii),r.audioVideo=!0;let i;try{i=n.createDataChannel("_PEERJSTEST",{ordered:!0}),r.data=!0,r.reliable=!!i.ordered;try{i.binaryType="blob",r.binaryBlob=!at.isIOS}catch{}}catch{}finally{i&&i.close()}}catch{}finally{n&&n.close()}return r})(),this.validateId=mo,this.randomToken=oi}},re=new nn,go="PeerJS: ";var on=class{get logLevel(){return this._logLevel}set logLevel(e){this._logLevel=e}log(...e){this._logLevel>=3&&this._print(3,...e)}warn(...e){this._logLevel>=2&&this._print(2,...e)}error(...e){this._logLevel>=1&&this._print(1,...e)}setLogFunction(e){this._print=e}_print(e,...r){let n=[go,...r];for(let i in n)n[i]instanceof Error&&(n[i]="("+n[i].name+") "+n[i].message);e>=3?console.log(...n):e>=2?console.warn("WARNING",...n):e>=1&&console.error("ERROR",...n)}constructor(){this._logLevel=0}},m=new on,hn={},yo=Object.prototype.hasOwnProperty,W="~";function lt(){}Object.create&&(lt.prototype=Object.create(null),new lt().__proto__||(W=!1));function vo(t,e,r){this.fn=t,this.context=e,this.once=r||!1}function si(t,e,r,n,i){if(typeof r!="function")throw new TypeError("The listener must be a function");var s=new vo(r,n||t,i),a=W?W+e:e;return t._events[a]?t._events[a].fn?t._events[a]=[t._events[a],s]:t._events[a].push(s):(t._events[a]=s,t._eventsCount++),t}function $t(t,e){--t._eventsCount===0?t._events=new lt:delete t._events[e]}function G(){this._events=new lt,this._eventsCount=0}G.prototype.eventNames=function(){var e=[],r,n;if(this._eventsCount===0)return e;for(n in r=this._events)yo.call(r,n)&&e.push(W?n.slice(1):n);return Object.getOwnPropertySymbols?e.concat(Object.getOwnPropertySymbols(r)):e};G.prototype.listeners=function(e){var r=W?W+e:e,n=this._events[r];if(!n)return[];if(n.fn)return[n.fn];for(var i=0,s=n.length,a=new Array(s);i<s;i++)a[i]=n[i].fn;return a};G.prototype.listenerCount=function(e){var r=W?W+e:e,n=this._events[r];return n?n.fn?1:n.length:0};G.prototype.emit=function(e,r,n,i,s,a){var o=W?W+e:e;if(!this._events[o])return!1;var c=this._events[o],l=arguments.length,f,u;if(c.fn){switch(c.once&&this.removeListener(e,c.fn,void 0,!0),l){case 1:return c.fn.call(c.context),!0;case 2:return c.fn.call(c.context,r),!0;case 3:return c.fn.call(c.context,r,n),!0;case 4:return c.fn.call(c.context,r,n,i),!0;case 5:return c.fn.call(c.context,r,n,i,s),!0;case 6:return c.fn.call(c.context,r,n,i,s,a),!0}for(u=1,f=new Array(l-1);u<l;u++)f[u-1]=arguments[u];c.fn.apply(c.context,f)}else{var p=c.length,y;for(u=0;u<p;u++)switch(c[u].once&&this.removeListener(e,c[u].fn,void 0,!0),l){case 1:c[u].fn.call(c[u].context);break;case 2:c[u].fn.call(c[u].context,r);break;case 3:c[u].fn.call(c[u].context,r,n);break;case 4:c[u].fn.call(c[u].context,r,n,i);break;default:if(!f)for(y=1,f=new Array(l-1);y<l;y++)f[y-1]=arguments[y];c[u].fn.apply(c[u].context,f)}}return!0};G.prototype.on=function(e,r,n){return si(this,e,r,n,!1)};G.prototype.once=function(e,r,n){return si(this,e,r,n,!0)};G.prototype.removeListener=function(e,r,n,i){var s=W?W+e:e;if(!this._events[s])return this;if(!r)return $t(this,s),this;var a=this._events[s];if(a.fn)a.fn===r&&(!i||a.once)&&(!n||a.context===n)&&$t(this,s);else{for(var o=0,c=[],l=a.length;o<l;o++)(a[o].fn!==r||i&&!a[o].once||n&&a[o].context!==n)&&c.push(a[o]);c.length?this._events[s]=c.length===1?c[0]:c:$t(this,s)}return this};G.prototype.removeAllListeners=function(e){var r;return e?(r=W?W+e:e,this._events[r]&&$t(this,r)):(this._events=new lt,this._eventsCount=0),this};G.prototype.off=G.prototype.removeListener;G.prototype.addListener=G.prototype.on;G.prefixed=W;G.EventEmitter=G;hn=G;var Ie={};we(Ie,"ConnectionType",()=>Te);we(Ie,"PeerErrorType",()=>D);we(Ie,"BaseConnectionErrorType",()=>sn);we(Ie,"DataConnectionErrorType",()=>dn);we(Ie,"SerializationType",()=>Ht);we(Ie,"SocketEventType",()=>Ee);we(Ie,"ServerMessageType",()=>$);var Te=(function(t){return t.Data="data",t.Media="media",t})({}),D=(function(t){return t.BrowserIncompatible="browser-incompatible",t.Disconnected="disconnected",t.InvalidID="invalid-id",t.InvalidKey="invalid-key",t.Network="network",t.PeerUnavailable="peer-unavailable",t.SslUnavailable="ssl-unavailable",t.ServerError="server-error",t.SocketError="socket-error",t.SocketClosed="socket-closed",t.UnavailableID="unavailable-id",t.WebRTC="webrtc",t})({}),sn=(function(t){return t.NegotiationFailed="negotiation-failed",t.ConnectionClosed="connection-closed",t})({}),dn=(function(t){return t.NotOpenYet="not-open-yet",t.MessageToBig="message-too-big",t})({}),Ht=(function(t){return t.Binary="binary",t.BinaryUTF8="binary-utf8",t.JSON="json",t.None="raw",t})({}),Ee=(function(t){return t.Message="message",t.Disconnected="disconnected",t.Error="error",t.Close="close",t})({}),$=(function(t){return t.Heartbeat="HEARTBEAT",t.Candidate="CANDIDATE",t.Offer="OFFER",t.Answer="ANSWER",t.Open="OPEN",t.Error="ERROR",t.IdTaken="ID-TAKEN",t.InvalidKey="INVALID-KEY",t.Leave="LEAVE",t.Expire="EXPIRE",t})({}),ai="1.5.5",an=class extends hn.EventEmitter{constructor(e,r,n,i,s,a=5e3){super(),this.pingInterval=a,this._disconnected=!0,this._messagesQueue=[];let o=e?"wss://":"ws://";this._baseUrl=o+r+":"+n+i+"peerjs?key="+s}start(e,r){this._id=e;let n=`${this._baseUrl}&id=${e}&token=${r}`;this._socket||!this._disconnected||(this._socket=new WebSocket(n+"&version="+ai),this._disconnected=!1,this._socket.onmessage=i=>{let s;try{s=JSON.parse(i.data),m.log("Server message received:",s)}catch{m.log("Invalid server message",i.data);return}this.emit(Ee.Message,s)},this._socket.onclose=i=>{this._disconnected||(m.log("Socket closed.",i),this._cleanup(),this._disconnected=!0,this.emit(Ee.Disconnected))},this._socket.onopen=()=>{this._disconnected||(this._sendQueuedMessages(),m.log("Socket open"),this._scheduleHeartbeat())})}_scheduleHeartbeat(){this._wsPingTimer=setTimeout(()=>{this._sendHeartbeat()},this.pingInterval)}_sendHeartbeat(){if(!this._wsOpen()){m.log("Cannot send heartbeat, because socket closed");return}let e=JSON.stringify({type:$.Heartbeat});this._socket.send(e),this._scheduleHeartbeat()}_wsOpen(){return!!this._socket&&this._socket.readyState===1}_sendQueuedMessages(){let e=[...this._messagesQueue];this._messagesQueue=[];for(let r of e)this.send(r)}send(e){if(this._disconnected)return;if(!this._id){this._messagesQueue.push(e);return}if(!e.type){this.emit(Ee.Error,"Invalid message");return}if(!this._wsOpen())return;let r=JSON.stringify(e);this._socket.send(r)}close(){this._disconnected||(this._cleanup(),this._disconnected=!0)}_cleanup(){this._socket&&(this._socket.onopen=this._socket.onmessage=this._socket.onclose=null,this._socket.close(),this._socket=void 0),clearTimeout(this._wsPingTimer)}},Kt=class{constructor(e){this.connection=e}startConnection(e){let r=this._startPeerConnection();if(this.connection.peerConnection=r,this.connection.type===Te.Media&&e._stream&&this._addTracksToConnection(e._stream,r),e.originator){let n=this.connection,i={ordered:!!e.reliable},s=r.createDataChannel(n.label,i);n._initializeDataChannel(s),this._makeOffer()}else this.handleSDP("OFFER",e.sdp)}_startPeerConnection(){m.log("Creating RTCPeerConnection.");let e=new RTCPeerConnection(this.connection.provider.options.config);return this._setupListeners(e),e}_setupListeners(e){let r=this.connection.peer,n=this.connection.connectionId,i=this.connection.type,s=this.connection.provider;m.log("Listening for ICE candidates."),e.onicecandidate=a=>{!a.candidate||!a.candidate.candidate||(m.log(`Received ICE candidates for ${r}:`,a.candidate),s.socket.send({type:$.Candidate,payload:{candidate:a.candidate,type:i,connectionId:n},dst:r}))},e.oniceconnectionstatechange=()=>{switch(e.iceConnectionState){case"failed":m.log("iceConnectionState is failed, closing connections to "+r),this.connection.emitError(sn.NegotiationFailed,"Negotiation of connection to "+r+" failed."),this.connection.close();break;case"closed":m.log("iceConnectionState is closed, closing connections to "+r),this.connection.emitError(sn.ConnectionClosed,"Connection to "+r+" closed."),this.connection.close();break;case"disconnected":m.log("iceConnectionState changed to disconnected on the connection with "+r);break;case"completed":e.onicecandidate=()=>{};break}this.connection.emit("iceStateChanged",e.iceConnectionState)},m.log("Listening for data channel"),e.ondatachannel=a=>{m.log("Received data channel");let o=a.channel;s.getConnection(r,n)._initializeDataChannel(o)},m.log("Listening for remote stream"),e.ontrack=a=>{m.log("Received remote stream");let o=a.streams[0],c=s.getConnection(r,n);if(c.type===Te.Media){let l=c;this._addStreamToMediaConnection(o,l)}}}cleanup(){m.log("Cleaning up PeerConnection to "+this.connection.peer);let e=this.connection.peerConnection;if(!e)return;this.connection.peerConnection=null,e.onicecandidate=e.oniceconnectionstatechange=e.ondatachannel=e.ontrack=()=>{};let r=e.signalingState!=="closed",n=!1,i=this.connection.dataChannel;i&&(n=!!i.readyState&&i.readyState!=="closed"),(r||n)&&e.close()}async _makeOffer(){let e=this.connection.peerConnection,r=this.connection.provider;try{let n=await e.createOffer(this.connection.options.constraints);m.log("Created offer."),this.connection.options.sdpTransform&&typeof this.connection.options.sdpTransform=="function"&&(n.sdp=this.connection.options.sdpTransform(n.sdp)||n.sdp);try{await e.setLocalDescription(n),m.log("Set localDescription:",n,`for:${this.connection.peer}`);let i={sdp:n,type:this.connection.type,connectionId:this.connection.connectionId,metadata:this.connection.metadata};if(this.connection.type===Te.Data){let s=this.connection;i={...i,label:s.label,reliable:s.reliable,serialization:s.serialization}}r.socket.send({type:$.Offer,payload:i,dst:this.connection.peer})}catch(i){i!="OperationError: Failed to set local offer sdp: Called in wrong state: kHaveRemoteOffer"&&(r.emitError(D.WebRTC,i),m.log("Failed to setLocalDescription, ",i))}}catch(n){r.emitError(D.WebRTC,n),m.log("Failed to createOffer, ",n)}}async _makeAnswer(){let e=this.connection.peerConnection,r=this.connection.provider;try{let n=await e.createAnswer();m.log("Created answer."),this.connection.options.sdpTransform&&typeof this.connection.options.sdpTransform=="function"&&(n.sdp=this.connection.options.sdpTransform(n.sdp)||n.sdp);try{await e.setLocalDescription(n),m.log("Set localDescription:",n,`for:${this.connection.peer}`),r.socket.send({type:$.Answer,payload:{sdp:n,type:this.connection.type,connectionId:this.connection.connectionId},dst:this.connection.peer})}catch(i){r.emitError(D.WebRTC,i),m.log("Failed to setLocalDescription, ",i)}}catch(n){r.emitError(D.WebRTC,n),m.log("Failed to create answer, ",n)}}async handleSDP(e,r){r=new RTCSessionDescription(r);let n=this.connection.peerConnection,i=this.connection.provider;m.log("Setting remote description",r);let s=this;try{await n.setRemoteDescription(r),m.log(`Set remoteDescription:${e} for:${this.connection.peer}`),e==="OFFER"&&await s._makeAnswer()}catch(a){i.emitError(D.WebRTC,a),m.log("Failed to setRemoteDescription, ",a)}}async handleCandidate(e){m.log("handleCandidate:",e);try{await this.connection.peerConnection.addIceCandidate(e),m.log(`Added ICE candidate for:${this.connection.peer}`)}catch(r){this.connection.provider.emitError(D.WebRTC,r),m.log("Failed to handleCandidate, ",r)}}_addTracksToConnection(e,r){if(m.log(`add tracks from stream ${e.id} to peer connection`),!r.addTrack)return m.error("Your browser does't support RTCPeerConnection#addTrack. Ignored.");e.getTracks().forEach(n=>{r.addTrack(n,e)})}_addStreamToMediaConnection(e,r){m.log(`add stream ${e.id} to media connection ${r.connectionId}`),r.addStream(e)}},Vt=class extends hn.EventEmitter{emitError(e,r){m.error("Error:",r),this.emit("error",new cn(`${e}`,r))}},cn=class extends Error{constructor(e,r){typeof r=="string"?super(r):(super(),Object.assign(this,r)),this.type=e}},Yt=class extends Vt{get open(){return this._open}constructor(e,r,n){super(),this.peer=e,this.provider=r,this.options=n,this._open=!1,this.metadata=n.metadata}},Jt=class t extends Yt{static#e=this.ID_PREFIX="mc_";get type(){return Te.Media}get localStream(){return this._localStream}get remoteStream(){return this._remoteStream}constructor(e,r,n){super(e,r,n),this._localStream=this.options._stream,this.connectionId=this.options.connectionId||t.ID_PREFIX+re.randomToken(),this._negotiator=new Kt(this),this._localStream&&this._negotiator.startConnection({_stream:this._localStream,originator:!0})}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{m.log(`DC#${this.connectionId} dc connection success`),this.emit("willCloseOnRemote")},this.dataChannel.onclose=()=>{m.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}addStream(e){m.log("Receiving stream",e),this._remoteStream=e,super.emit("stream",e)}handleMessage(e){let r=e.type,n=e.payload;switch(e.type){case $.Answer:this._negotiator.handleSDP(r,n.sdp),this._open=!0;break;case $.Candidate:this._negotiator.handleCandidate(n.candidate);break;default:m.warn(`Unrecognized message type:${r} from peer:${this.peer}`);break}}answer(e,r={}){if(this._localStream){m.warn("Local stream already exists on this MediaConnection. Are you answering a call twice?");return}this._localStream=e,r&&r.sdpTransform&&(this.options.sdpTransform=r.sdpTransform),this._negotiator.startConnection({...this.options._payload,_stream:e});let n=this.provider._getMessages(this.connectionId);for(let i of n)this.handleMessage(i);this._open=!0}close(){this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this._localStream=null,this._remoteStream=null,this.provider&&(this.provider._removeConnection(this),this.provider=null),this.options&&this.options._stream&&(this.options._stream=null),this.open&&(this._open=!1,super.emit("close"))}},ln=class{constructor(e){this._options=e}_buildRequest(e){let r=this._options.secure?"https":"http",{host:n,port:i,path:s,key:a}=this._options,o=new URL(`${r}://${n}:${i}${s}${a}/${e}`);return o.searchParams.set("ts",`${Date.now()}${Math.random()}`),o.searchParams.set("version",ai),fetch(o.href,{referrerPolicy:this._options.referrerPolicy})}async retrieveId(){try{let e=await this._buildRequest("id");if(e.status!==200)throw new Error(`Error. Status:${e.status}`);return e.text()}catch(e){m.error("Error retrieving ID",e);let r="";throw this._options.path==="/"&&this._options.host!==re.CLOUD_HOST&&(r=" If you passed in a `path` to your self-hosted PeerServer, you'll also need to pass in that same path when creating a new Peer."),new Error("Could not get an ID from the server."+r)}}async listAllPeers(){try{let e=await this._buildRequest("peers");if(e.status!==200){if(e.status===401){let r="";throw this._options.host===re.CLOUD_HOST?r="It looks like you're using the cloud server. You can email team@peerjs.com to enable peer listing for your API key.":r="You need to enable `allow_discovery` on your self-hosted PeerServer to use this feature.",new Error("It doesn't look like you have permission to list peers IDs. "+r)}throw new Error(`Error. Status:${e.status}`)}return e.json()}catch(e){throw m.error("Error retrieving list peers",e),new Error("Could not get list peers from the server."+e)}}},qt=class t extends Yt{static#e=this.ID_PREFIX="dc_";static#t=this.MAX_BUFFERED_AMOUNT=8388608;get type(){return Te.Data}constructor(e,r,n){super(e,r,n),this.connectionId=this.options.connectionId||t.ID_PREFIX+oi(),this.label=this.options.label||this.connectionId,this.reliable=!!this.options.reliable,this._negotiator=new Kt(this),this._negotiator.startConnection(this.options._payload||{originator:!0,reliable:this.reliable})}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{m.log(`DC#${this.connectionId} dc connection success`),this._open=!0,this.emit("open")},this.dataChannel.onmessage=r=>{m.log(`DC#${this.connectionId} dc onmessage:`,r.data)},this.dataChannel.onclose=()=>{m.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}close(e){if(e?.flush){this.send({__peerData:{type:"close"}});return}this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this.provider&&(this.provider._removeConnection(this),this.provider=null),this.dataChannel&&(this.dataChannel.onopen=null,this.dataChannel.onmessage=null,this.dataChannel.onclose=null,this.dataChannel=null),this.open&&(this._open=!1,super.emit("close"))}send(e,r=!1){if(!this.open){this.emitError(dn.NotOpenYet,"Connection is not open. You should listen for the `open` event before sending messages.");return}return this._send(e,r)}async handleMessage(e){let r=e.payload;switch(e.type){case $.Answer:await this._negotiator.handleSDP(e.type,r.sdp);break;case $.Candidate:await this._negotiator.handleCandidate(r.candidate);break;default:m.warn("Unrecognized message type:",e.type,"from peer:",this.peer);break}}},ft=class extends qt{get bufferSize(){return this._bufferSize}_initializeDataChannel(e){super._initializeDataChannel(e),this.dataChannel.binaryType="arraybuffer",this.dataChannel.addEventListener("message",r=>this._handleDataMessage(r))}_bufferedSend(e){(this._buffering||!this._trySend(e))&&(this._buffer.push(e),this._bufferSize=this._buffer.length)}_trySend(e){if(!this.open)return!1;if(this.dataChannel.bufferedAmount>qt.MAX_BUFFERED_AMOUNT)return this._buffering=!0,setTimeout(()=>{this._buffering=!1,this._tryBuffer()},50),!1;try{this.dataChannel.send(e)}catch(r){return m.error(`DC#:${this.connectionId} Error when sending:`,r),this._buffering=!0,this.close(),!1}return!0}_tryBuffer(){if(!this.open||this._buffer.length===0)return;let e=this._buffer[0];this._trySend(e)&&(this._buffer.shift(),this._bufferSize=this._buffer.length,this._tryBuffer())}close(e){if(e?.flush){this.send({__peerData:{type:"close"}});return}this._buffer=[],this._bufferSize=0,super.close()}constructor(...e){super(...e),this._buffer=[],this._bufferSize=0,this._buffering=!1}},ct=class extends ft{close(e){super.close(e),this._chunkedData={}}constructor(e,r,n){super(e,r,n),this.chunker=new Gt,this.serialization=Ht.Binary,this._chunkedData={}}_handleDataMessage({data:e}){let r=_r(e),n=r.__peerData;if(n){if(n.type==="close"){this.close();return}this._handleChunk(r);return}this.emit("data",r)}_handleChunk(e){let r=e.__peerData,n=this._chunkedData[r]||{data:[],count:0,total:e.total};if(n.data[e.n]=new Uint8Array(e.data),n.count++,this._chunkedData[r]=n,n.total===n.count){delete this._chunkedData[r];let i=po(n.data);this._handleDataMessage({data:i})}}_send(e,r){let n=kr(e);if(n instanceof Promise)return this._send_blob(n);if(!r&&n.byteLength>this.chunker.chunkedMTU){this._sendChunks(n);return}this._bufferedSend(n)}async _send_blob(e){let r=await e;if(r.byteLength>this.chunker.chunkedMTU){this._sendChunks(r);return}this._bufferedSend(r)}_sendChunks(e){let r=this.chunker.chunk(e);m.log(`DC#${this.connectionId} Try to send ${r.length} chunks...`);for(let n of r)this.send(n,!0)}},fn=class extends ft{_handleDataMessage({data:e}){super.emit("data",e)}_send(e,r){this._bufferedSend(e)}constructor(...e){super(...e),this.serialization=Ht.None}},un=class extends ft{_handleDataMessage({data:e}){let r=this.parse(this.decoder.decode(e)),n=r.__peerData;if(n&&n.type==="close"){this.close();return}this.emit("data",r)}_send(e,r){let n=this.encoder.encode(this.stringify(e));if(n.byteLength>=re.chunkedMTU){this.emitError(dn.MessageToBig,"Message too big for JSON channel");return}this._bufferedSend(n)}constructor(...e){super(...e),this.serialization=Ht.JSON,this.encoder=new TextEncoder,this.decoder=new TextDecoder,this.stringify=JSON.stringify,this.parse=JSON.parse}};var ut=class t extends Vt{static#e=this.DEFAULT_KEY="peerjs";get id(){return this._id}get options(){return this._options}get open(){return this._open}get socket(){return this._socket}get connections(){let e=Object.create(null);for(let[r,n]of this._connections)e[r]=n;return e}get destroyed(){return this._destroyed}get disconnected(){return this._disconnected}constructor(e,r){super(),this._serializers={raw:fn,json:un,binary:ct,"binary-utf8":ct,default:ct},this._id=null,this._lastServerId=null,this._destroyed=!1,this._disconnected=!1,this._open=!1,this._connections=new Map,this._lostMessages=new Map;let n;if(e&&e.constructor==Object?r=e:e&&(n=e.toString()),r={debug:0,host:re.CLOUD_HOST,port:re.CLOUD_PORT,path:"/",key:t.DEFAULT_KEY,token:re.randomToken(),config:re.defaultConfig,referrerPolicy:"strict-origin-when-cross-origin",serializers:{},...r},this._options=r,this._serializers={...this._serializers,...this.options.serializers},this._options.host==="/"&&(this._options.host=window.location.hostname),this._options.path&&(this._options.path[0]!=="/"&&(this._options.path="/"+this._options.path),this._options.path[this._options.path.length-1]!=="/"&&(this._options.path+="/")),this._options.secure===void 0&&this._options.host!==re.CLOUD_HOST?this._options.secure=re.isSecure():this._options.host==re.CLOUD_HOST&&(this._options.secure=!0),this._options.logFunction&&m.setLogFunction(this._options.logFunction),m.logLevel=this._options.debug||0,this._api=new ln(r),this._socket=this._createServerConnection(),!re.supports.audioVideo&&!re.supports.data){this._delayedAbort(D.BrowserIncompatible,"The current browser does not support WebRTC");return}if(n&&!re.validateId(n)){this._delayedAbort(D.InvalidID,`ID "${n}" is invalid`);return}n?this._initialize(n):this._api.retrieveId().then(i=>this._initialize(i)).catch(i=>this._abort(D.ServerError,i))}_createServerConnection(){let e=new an(this._options.secure,this._options.host,this._options.port,this._options.path,this._options.key,this._options.pingInterval);return e.on(Ee.Message,r=>{this._handleMessage(r)}),e.on(Ee.Error,r=>{this._abort(D.SocketError,r)}),e.on(Ee.Disconnected,()=>{this.disconnected||(this.emitError(D.Network,"Lost connection to server."),this.disconnect())}),e.on(Ee.Close,()=>{this.disconnected||this._abort(D.SocketClosed,"Underlying socket is already closed.")}),e}_initialize(e){this._id=e,this.socket.start(e,this._options.token)}_handleMessage(e){let r=e.type,n=e.payload,i=e.src;switch(r){case $.Open:this._lastServerId=this.id,this._open=!0,this.emit("open",this.id);break;case $.Error:this._abort(D.ServerError,n.msg);break;case $.IdTaken:this._abort(D.UnavailableID,`ID "${this.id}" is taken`);break;case $.InvalidKey:this._abort(D.InvalidKey,`API KEY "${this._options.key}" is invalid`);break;case $.Leave:m.log(`Received leave message from ${i}`),this._cleanupPeer(i),this._connections.delete(i);break;case $.Expire:this.emitError(D.PeerUnavailable,`Could not connect to peer ${i}`);break;case $.Offer:{let s=n.connectionId,a=this.getConnection(i,s);if(a&&(a.close(),m.warn(`Offer received for existing Connection ID:${s}`)),n.type===Te.Media){let c=new Jt(i,this,{connectionId:s,_payload:n,metadata:n.metadata});a=c,this._addConnection(i,a),this.emit("call",c)}else if(n.type===Te.Data){let c=new this._serializers[n.serialization](i,this,{connectionId:s,_payload:n,metadata:n.metadata,label:n.label,serialization:n.serialization,reliable:n.reliable});a=c,this._addConnection(i,a),this.emit("connection",c)}else{m.warn(`Received malformed connection type:${n.type}`);return}let o=this._getMessages(s);for(let c of o)a.handleMessage(c);break}default:{if(!n){m.warn(`You received a malformed message from ${i} of type ${r}`);return}let s=n.connectionId,a=this.getConnection(i,s);a&&a.peerConnection?a.handleMessage(e):s?this._storeMessage(s,e):m.warn("You received an unrecognized message:",e);break}}}_storeMessage(e,r){this._lostMessages.has(e)||this._lostMessages.set(e,[]),this._lostMessages.get(e).push(r)}_getMessages(e){let r=this._lostMessages.get(e);return r?(this._lostMessages.delete(e),r):[]}connect(e,r={}){if(r={serialization:"default",...r},this.disconnected){m.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect, or call reconnect on this peer if you believe its ID to still be available."),this.emitError(D.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}let n=new this._serializers[r.serialization](e,this,r);return this._addConnection(e,n),n}call(e,r,n={}){if(this.disconnected){m.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect."),this.emitError(D.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}if(!r){m.error("To call a peer, you must provide a stream from your browser's `getUserMedia`.");return}let i=new Jt(e,this,{...n,_stream:r});return this._addConnection(e,i),i}_addConnection(e,r){m.log(`add connection ${r.type}:${r.connectionId} to peerId:${e}`),this._connections.has(e)||this._connections.set(e,[]),this._connections.get(e).push(r)}_removeConnection(e){let r=this._connections.get(e.peer);if(r){let n=r.indexOf(e);n!==-1&&r.splice(n,1)}this._lostMessages.delete(e.connectionId)}getConnection(e,r){let n=this._connections.get(e);if(!n)return null;for(let i of n)if(i.connectionId===r)return i;return null}_delayedAbort(e,r){setTimeout(()=>{this._abort(e,r)},0)}_abort(e,r){m.error("Aborting!"),this.emitError(e,r),this._lastServerId?this.disconnect():this.destroy()}destroy(){this.destroyed||(m.log(`Destroy peer with ID:${this.id}`),this.disconnect(),this._cleanup(),this._destroyed=!0,this.emit("close"))}_cleanup(){for(let e of this._connections.keys())this._cleanupPeer(e),this._connections.delete(e);this.socket.removeAllListeners()}_cleanupPeer(e){let r=this._connections.get(e);if(r)for(let n of r)n.close()}disconnect(){if(this.disconnected)return;let e=this.id;m.log(`Disconnect peer with ID:${e}`),this._disconnected=!0,this._open=!1,this.socket.close(),this._lastServerId=e,this._id=null,this.emit("disconnected",e)}reconnect(){if(this.disconnected&&!this.destroyed)m.log(`Attempting reconnection to server with ID ${this._lastServerId}`),this._disconnected=!1,this._initialize(this._lastServerId);else{if(this.destroyed)throw new Error("This peer cannot reconnect to the server. It has already been destroyed.");if(!this.disconnected&&!this.open)m.error("In a hurry? We're still trying to make the initial connection!");else throw new Error(`Peer ${this.id} cannot reconnect because it is not disconnected from the server!`)}}listAllPeers(e=r=>{}){this._api.listAllPeers().then(r=>e(r)).catch(r=>this._abort(D.ServerError,r))}};var Co="jsnes-nes-mapper0-ntsc",So="lakesnes-snes-ntsc-v1",bo="mohrt-ps1-diagnostic-ntsc-v1",xo="mdcore-genesis-ntsc-v1",_o="arcadebridge-creator-v1",Wt=Object.freeze({NES:Object.freeze({system:"NES",coreId:Co,maxMask:255,maxROM:1048576,modes:[0,1,2],width:256,height:240}),SNES:Object.freeze({system:"SNES",coreId:So,maxMask:4095,maxROM:8389120,modes:[0],width:512,height:480}),PS1:Object.freeze({system:"PS1",coreId:bo,maxMask:16383,maxROM:4096,modes:[0],width:320,height:240}),GENESIS:Object.freeze({system:"GENESIS",coreId:xo,maxMask:4095,maxROM:4194304,modes:[0],width:320,height:240}),CREATOR:Object.freeze({system:"CREATOR",coreId:_o,maxMask:255,maxROM:524288,modes:[0],width:512,height:288})});function pn(t,e,r){return t==="NES"?e===256&&r===240:t==="SNES"?e===512&&r===480:t==="CREATOR"?e===512&&r===288:t==="GENESIS"||t==="PS1"?e===320&&r===240:!1}var ko=40,Eo=32,ci={ping:1e4,load:15e3,mode:1e4,open:15e3,close:3e3,receive:2500,tick:2500,localOpen:15e3,localTick:2500,journal:5e3,replay:24e4,shadowOpen:15e3,shadowClose:3e3,prefix:2500,shadowAppend:7e3,rekeyWinner:3e3,rekeyShadow:3e3},Xt=class{constructor({onFatal:e=()=>{},workerFactory:r=n=>new Worker(n,{type:"module",name:"arcadebridge-nes"})}={}){this.worker=r(new URL("./core/runtime-bellwake.mjs?v=5ceefca1a101cfde8585",import.meta.url)),this.pending=new Map,this.next=0,this.packetPending=0,this.closed=!1,this.onFatal=e,this.worker.onmessage=n=>this.reply(n.data),this.worker.onerror=n=>{n.preventDefault?.(),this.terminate(new Error("Emulator worker failed"))},this.worker.onmessageerror=()=>this.terminate(new Error("Emulator worker message error"))}terminate(e=Error("Emulator worker terminated"),r=!0){if(!this.closed){this.closed=!0,this.worker.onmessage=this.worker.onerror=this.worker.onmessageerror=null,this.worker.terminate();for(let n of this.pending.values())clearTimeout(n.timer),n.reject(e);this.pending.clear(),this.packetPending=0,r&&this.onFatal(e)}}request(e,r={},n=[]){if(this.closed)return Promise.reject(Error("Emulator worker is closed"));if(!Object.hasOwn(ci,e))return Promise.reject(Error("Unknown worker operation"));if(this.pending.size>=ko||e==="receive"&&this.packetPending>=Eo){let s=Error("Emulator worker input backlog");return this.terminate(s),Promise.reject(s)}let i=++this.next;return new Promise((s,a)=>{e==="receive"&&this.packetPending++;let o=setTimeout(()=>this.terminate(Error("Emulator worker "+e+" timed out")),ci[e]);this.pending.set(i,{op:e,resolve:s,reject:a,timer:o});try{this.worker.postMessage({rid:i,op:e,...r},n)}catch(c){this.terminate(c)}})}reply(e){if(this.closed)return;if(typeof e?.fatal=="string")return this.terminate(Error(e.fatal));let r=this.pending.get(e?.rid);if(!r||typeof e.ok!="boolean")return this.terminate(Error("Unexpected emulator worker response"));this.pending.delete(e.rid),clearTimeout(r.timer),r.op==="receive"&&this.packetPending--,e.ok?r.resolve(e.value):r.reject(Error(String(e.error||"Emulator worker rejected operation").slice(0,240)))}ready(){return this.request("ping")}load(e,r,n=""){return!(e instanceof ArrayBuffer)||e.byteLength>8389120?Promise.reject(Error("Invalid local ROM size")):this.request("load",{bytes:e,mode:r,name:n},[e])}mode(e){return this.request("mode",{mode:e})}open(e,r,n,i){return this.request("open",{id:e,seat:r,mode:n,identity:i})}close(e){return this.request("close",{id:e})}tick(e,r,n){return this.request("tick",{id:e,mask:r,limit:n,...bellwakeHD.display()})}shadowOpen(e){return this.request("shadowOpen",{id:e})}shadowClose(e){return this.request("shadowClose",{id:e})}prefix(e,r,n){return this.request("prefix",{id:e,start:r,end:n})}shadowAppend(e,r,n){return this.request("shadowAppend",{id:e,start:r,bytes:n},[n])}rekeyWinner(e){return this.request("rekeyWinner",e)}rekeyShadow(e){return this.request("rekeyShadow",e)}journal(e,r){return this.request("journal",{id:e,frame:r})}replay(e){return this.request("replay",e,[e.bytes])}localOpen(e,r,n){return this.request("localOpen",{id:e,mode:r,identity:n})}localTick(e,r,n){return this.request("localTick",{id:e,mask:r,mask2:n})}receive(e,r){return!(r instanceof ArrayBuffer)||r.byteLength<156||r.byteLength>540?Promise.reject(Error("Invalid input packet")):this.request("receive",{id:e,packet:r,...bellwakeHD.display()},[r])}};var ht=class{constructor(){this.serial=0,this.pending=new Map}press(e){if(![1,2,4,8,16,32,64,128,256,512,1024,2048,4096,8192].includes(e))throw Error("Invalid button edge");this.pending.set(e,++this.serial)}sample(e){let r=e,n=[...this.pending];for(let[i]of n)r|=i;return{mask:r,tokens:n}}ack(e){for(let[r,n]of e.tokens)this.pending.get(r)===n&&this.pending.delete(r)}clear(){this.pending.clear()}};function li(t){try{return Array.from(t.getGamepads?.()||[]).filter(e=>e?.connected&&Number.isInteger(e.index)&&e.index>=0).sort((e,r)=>e.index-r.index)}catch{return[]}}function fi(t,e,r=[null,null],n=i=>i.mapping==="standard"){let i=t.filter(n).map(o=>o.index),s=[null,null],a=new Set;for(let o=0;o<2;o++)e[o]>=0&&i.includes(e[o])&&!a.has(e[o])&&(s[o]=e[o],a.add(s[o]));for(let o=0;o<2;o++)e[o]===-2&&i.includes(r[o])&&!a.has(r[o])&&(s[o]=r[o],a.add(r[o]));for(let o=0;o<2;o++)if(e[o]===-2&&s[o]===null){let c=i.find(l=>!a.has(l));c!==void 0&&(s[o]=c,a.add(c))}return s}function ui(t,e){if(!t?.connected||t.mapping!=="standard")return 0;let r=a=>!!t.buttons?.[a]?.pressed||Number(t.buttons?.[a]?.value)>=.5,n=Number(t.axes?.[0])||0,i=Number(t.axes?.[1])||0,s=(n<-.5||r(14)?1:0)|(n>.5||r(15)?2:0)|(i<-.5||r(12)?4:0)|(i>.5||r(13)?8:0);return e==="PS1"?s|=(r(1)?16:0)|(r(0)?32:0)|(r(3)?64:0)|(r(2)?128:0)|(r(4)?256:0)|(r(5)?512:0)|(r(8)?1024:0)|(r(9)?2048:0)|(r(6)?4096:0)|(r(7)?8192:0):e==="SNES"?s|=(r(1)?16:0)|(r(0)?32:0)|(r(3)?64:0)|(r(2)?128:0)|(r(4)?256:0)|(r(5)?512:0)|(r(8)?1024:0)|(r(9)?2048:0):e==="GENESIS"?s|=(r(2)?16:0)|(r(0)?32:0)|(r(1)?64:0)|(r(3)?128:0)|(r(4)?256:0)|(r(5)?512:0)|(r(8)?1024:0)|(r(9)?2048:0):s|=(r(0)?16:0)|(r(2)?32:0)|(r(8)?64:0)|(r(9)?128:0),(s&3)===3&&(s&=-4),(s&12)===12&&(s&=-13),s}function hi(t,e){return(e==="PS1"?["Left","Right","Up","Down","Circle","Cross","Triangle","Square","L1","R1","Select","Start","L2","R2"]:e==="GENESIS"?["Left","Right","Up","Down","A","B","C","X","Y","Z","Mode","Start"]:e==="SNES"?["Left","Right","Up","Down","A","B","X","Y","L","R","Select","Start"]:["Left","Right","Up","Down","A","B","Select","Start"]).filter((n,i)=>t&1<<i).join(" + ")||"No buttons pressed"}var ge=[["left","Left direction"],["right","Right direction"],["up","Up direction"],["down","Down direction"],["bottom","Bottom face button (Cross / A / B)"],["leftFace","Left face button (Square / X / Y)"],["select","Select / Share / View"],["start","Start / Options / Menu"],["rightFace","Right face button (Circle / B / A)",!0],["top","Top face button (Triangle / Y / X)",!0],["l","Left shoulder / L1 / LB",!0],["r","Right shoulder / R1 / RB",!0]],gn="arcadebridge-controller-profiles-v1",To=ge.filter(t=>!t[2]).map(t=>t[0]),Zt=t=>Number.isFinite(t)&&Math.abs(t)<=8,De=t=>JSON.stringify([String(t?.id||"").slice(0,160),t?.buttons?.length||0,t?.axes?.length||0,t?.mapping||""]),er=t=>!!t?.pressed||Number(t?.value)>=.5;function vn(t){return Array.from(t.axes||[],e=>Zt(e)?e:0)}function Ro(t,e){return!Array.from(t.buttons||[]).some(er)&&vn(t).every((r,n)=>Math.abs(r-(e[n]??0))<.18)}function Po(t,e){let r=Array.from(t.buttons||[]).flatMap((o,c)=>er(o)?[c]:[]);if(r.length===1)return{kind:"button",index:r[0]};if(r.length>1)return null;let n=vn(t).flatMap((o,c)=>Math.abs(o-(e[c]??0))>=.5?[{index:c,target:o,base:e[c]??0}]:[]);if(n.length!==1)return null;let{index:i,target:s,base:a}=n[0];return{kind:"axis",index:i,base:a,target:s,mode:Math.abs(a)>1.05?"position":"direction"}}function Qt(t,e){return!t||!Number.isInteger(t.index)||t.index<0?!1:t.kind==="button"?t.index<(e.buttons?.length||0):t.kind==="axis"&&t.index<(e.axes?.length||0)&&Zt(t.base)&&Zt(t.target)&&Math.abs(t.target-t.base)>=.5&&["position","direction"].includes(t.mode)}function di(t,e){return!t||!e||t.kind!==e.kind||t.index!==e.index?!1:t.kind==="button"?!0:t.mode==="position"&&e.mode==="position"?Math.abs(t.target-e.target)<.16:Math.sign(t.target-t.base)===Math.sign(e.target-e.base)}function yn(t,e){if(!t||t.key!==De(e)||!t.bindings||typeof t.bindings!="object")return!1;let r=Object.entries(t.bindings),n=new Set(ge.map(i=>i[0]));return To.every(i=>Qt(t.bindings[i],e))&&r.every(([i,s],a)=>n.has(i)&&Qt(s,e)&&!r.slice(0,a).some(([,o])=>di(s,o)))}function Ao(t,e){if(!Qt(t,e))return!1;if(t.kind==="button")return er(e.buttons[t.index]);let r=Number(e.axes[t.index]);return Zt(r)?t.mode==="position"?Math.abs(r-t.target)<=.12:Math.sign(t.target-t.base)*(r-t.base)>=Math.max(.25,Math.abs(t.target-t.base)*.45):!1}function wo(t,e,r){if(!t?.connected||!yn(e,t))return 0;let n=r==="GENESIS"?["left","right","up","down","leftFace","bottom","rightFace","top","l","r","select","start"]:r==="SNES"||r==="PS1"?["left","right","up","down","rightFace","bottom","top","leftFace","l","r","select","start"]:["left","right","up","down","bottom","leftFace","select","start"],i=0;return n.forEach((s,a)=>{Ao(e.bindings[s],t)&&(i|=1<<a)}),(i&3)===3&&(i&=-4),(i&12)===12&&(i&=-13),i}function Io(t){let e=new Map;try{let r=JSON.parse(t?.getItem(gn)||"[]");if(Array.isArray(r))for(let n of r.slice(-32))n&&typeof n.key=="string"&&n.key.length<240&&n.bindings&&typeof n.bindings=="object"&&e.set(n.key,n)}catch{}return{get:r=>{let n=e.get(De(r));return yn(n,r)?n:null},save(r,n){let i={key:De(r),bindings:n};if(!yn(i,r))throw Error("Incomplete or duplicate controller profile");for(e.delete(i.key),e.set(i.key,i);e.size>32;)e.delete(e.keys().next().value);try{t?.setItem(gn,JSON.stringify([...e.values()]))}catch{return!1}return!0},remove(r){e.delete(De(r));try{t?.setItem(gn,JSON.stringify([...e.values()]))}catch{}},count:()=>e.size}}function pi({changed:t,canLearn:e}){let r=v=>document.getElementById(v),n;try{n=window.localStorage}catch{}let i=Io(n),s="",a=[],o=null,c=r("learnPrompt"),l=r("learnDevice"),f=r("learnStart"),u=r("learnCancel"),p=r("learnSkip"),y=r("learnForget");function x(v){c.textContent!==v&&(c.textContent=v)}function _(){return!!o}function L(){return a.find(v=>v.index===Number(l.value))}function J(){f.disabled=!L()||_()||!e(),u.hidden=!_(),p.hidden=!o||!ge[o.step]?.[2],p.disabled=!o||o.phase!=="capture",y.disabled=!L()||!i.get(L())||_()||!e()}function ie(v){o=null,x(v),J()}function q(v){try{let U=i.save(v,o.bindings);ie("Controller learned and assigned when available. "+(U?"Mapping saved on this browser.":"Mapping works until this page closes.")),t()}catch(U){ie(U.message)}}function H(v){o.step++,o.phase="release",o.quiet=0,o.step===ge.length?q(v):x("Release all buttons and sticks. Next: "+ge[o.step][1]),J()}f.onclick=()=>{let v=L();!v||!e()||(o={index:v.index,key:De(v),bindings:{},step:0,phase:"initial",last:null,quiet:0,baseline:null},x("Release everything for a moment, then follow the prompts."),J())},u.onclick=()=>ie("Learning cancelled. Previous mapping preserved."),y.onclick=()=>{let v=L();v&&e()&&(i.remove(v),x("Learned mapping cleared. Standard mapping remains if provided by browser."),t(),J())},p.onclick=()=>{let v=L();o&&v&&ge[o.step]?.[2]&&o.phase==="capture"&&H(v)},l.onchange=J;function je(v){a=v;let U=v.map(I=>I.index+":"+De(I)+":"+!!i.get(I)).join("|");if(U!==s){s=U;let I=l.value;l.replaceChildren(...v.map(k=>new Option(String(k.id||"Controller "+(k.index+1)).slice(0,100)+(i.get(k)?" \u2022 learned":k.mapping==="standard"?" \u2022 standard":" \u2022 needs learning"),String(k.index)))),Array.from(l.options).some(k=>k.value===I)&&(l.value=I)}if(o){let I=v.find(k=>k.index===o.index&&De(k)===o.key);if(!I||!e())ie("Learning stopped. Reconnect controller or exit the active game and retry.");else if(o.phase==="initial"){let k=vn(I);!Array.from(I.buttons||[]).some(er)&&o.last&&k.every((ae,P)=>Math.abs(ae-o.last[P])<.04)?o.quiet++:o.quiet=0,o.last=k,o.quiet>=12&&(o.baseline=k,o.phase="capture",x("Press or move: "+ge[o.step][1]))}else if(o.phase==="release")Ro(I,o.baseline)?o.quiet++:o.quiet=0,o.quiet>=5&&(o.phase="capture",x("Press or move: "+ge[o.step][1]));else{let k=Po(I,o.baseline);k&&Qt(k,I)&&(Object.values(o.bindings).some(ae=>di(k,ae))?x("That control is already used. Release it and press "+ge[o.step][1]):(o.bindings[ge[o.step][0]]=k,H(I)))}}J()}return{poll:je,active:_,getProfile:i.get,usable:v=>v.mapping==="standard"||!!i.get(v),mask:(v,U,I)=>v&&i.get(v)?wo(v,i.get(v),U):I(v,U)}}var F=Uint8Array,Je=Uint16Array,Do=Int32Array,mi=new F([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),gi=new F([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Mo=new F([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),yi=function(t,e){for(var r=new Je(31),n=0;n<31;++n)r[n]=e+=1<<t[n-1];for(var i=new Do(r[30]),n=1;n<30;++n)for(var s=r[n];s<r[n+1];++s)i[s]=s-r[n]<<5|n;return{b:r,r:i}},vi=yi(mi,2),Ci=vi.b,Oo=vi.r;Ci[28]=258,Oo[258]=28;var Si=yi(gi,0),Lo=Si.b,Vs=Si.r,bn=new Je(32768);for(E=0;E<32768;++E)Se=(E&43690)>>1|(E&21845)<<1,Se=(Se&52428)>>2|(Se&13107)<<2,Se=(Se&61680)>>4|(Se&3855)<<4,bn[E]=((Se&65280)>>8|(Se&255)<<8)>>1;var Se,E,dt=(function(t,e,r){for(var n=t.length,i=0,s=new Je(e);i<n;++i)t[i]&&++s[t[i]-1];var a=new Je(e);for(i=1;i<e;++i)a[i]=a[i-1]+s[i-1]<<1;var o;if(r){o=new Je(1<<e);var c=15-e;for(i=0;i<n;++i)if(t[i])for(var l=i<<4|t[i],f=e-t[i],u=a[t[i]-1]++<<f,p=u|(1<<f)-1;u<=p;++u)o[bn[u]>>c]=l}else for(o=new Je(n),i=0;i<n;++i)t[i]&&(o[i]=bn[a[t[i]-1]++]>>15-t[i]);return o}),pt=new F(288);for(E=0;E<144;++E)pt[E]=8;var E;for(E=144;E<256;++E)pt[E]=9;var E;for(E=256;E<280;++E)pt[E]=7;var E;for(E=280;E<288;++E)pt[E]=8;var E,bi=new F(32);for(E=0;E<32;++E)bi[E]=5;var E;var Bo=dt(pt,9,1);var No=dt(bi,5,1),Cn=function(t){for(var e=t[0],r=1;r<t.length;++r)t[r]>e&&(e=t[r]);return e},le=function(t,e,r){var n=e/8|0;return(t[n]|t[n+1]<<8)>>(e&7)&r},Sn=function(t,e){var r=e/8|0;return(t[r]|t[r+1]<<8|t[r+2]<<16)>>(e&7)},zo=function(t){return(t+7)/8|0},xn=function(t,e,r){return(e==null||e<0)&&(e=0),(r==null||r>t.length)&&(r=t.length),new F(t.subarray(e,r))};var Uo=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","invalid extra field","date not in range 1980-2099","filename too long","stream finishing","invalid zip data","comment too long"],fe=function(t,e,r){var n=new Error(e||Uo[t]);if(n.code=t,Error.captureStackTrace&&Error.captureStackTrace(n,fe),!r)throw n;return n},jo=function(t,e,r,n){var i=t.length,s=n?n.length:0,a=i*8,o=!r,c=e.i,l=o||c!=2,f=e.f||0,u=e.p||0,p=e.b||0,y=e.l,x=e.d,_=e.m,L=e.n;if(!i||f&&!y)return o?new F(0):r.subarray(0,e.b||0);o&&(r=new F(i*3));var J=function(Gn){var Kn=r.length;if(Gn>Kn){var Vn=new F(Math.max(Kn*2,Gn));Vn.set(r),r=Vn}};do{if(!y){f=le(t,u,1);var ie=le(t,u+1,3);if(u+=3,ie)if(ie==1)y=Bo,x=No,_=9,L=5;else if(ie==2){var v=le(t,u,31)+257,U=le(t,u+10,15)+4,I=v+le(t,u+5,31)+1;u+=14;for(var k=new F(I),ae=new F(19),P=0;P<U;++P)ae[Mo[P]]=le(t,u+P*3,7);u+=U*3;for(var j=Cn(ae),Fe=(1<<j)-1,gr=dt(ae,j,1),P=0;P<I;){var $e=gr[le(t,u,Fe)];u+=$e&15;var q=$e>>4;if(q<16)k[P++]=q;else{var ce=0,ke=0;for(q==16?(ke=3+le(t,u,3),u+=2,ce=k[P-1]):q==17?(ke=3+le(t,u,7),u+=3):q==18&&(ke=11+le(t,u,127),u+=7);ke--;)k[P++]=ce}}var At=k.subarray(0,v),de=k.subarray(v);_=Cn(At),L=Cn(de),y=dt(At,_,1),x=dt(de,L,1)}else fe(1);else{var q=zo(u)+4,H=t[q-4]|t[q-3]<<8,je=q+H;if(je>i){c&&fe(0);break}l&&J(p+H),r.set(t.subarray(q,Math.min(je,q+r.length-p)),p),e.b=p+=H,e.p=u=je*8,e.f=f;continue}if(u>a){c&&fe(0);break}}l&&J(p+131072);for(var yr=(1<<_)-1,wt=(1<<L)-1,Ge=u;;Ge=u){var ce=y[Sn(t,u)&yr],pe=ce>>4;if(u+=ce&15,u>a){c&&fe(0);break}if(ce||fe(2),pe<256)r[p++]=pe;else if(pe==256){Ge=u,y=null;break}else{var Qe=pe-254;if(pe>264){var P=pe-257,Pe=mi[P];Qe=le(t,u,(1<<Pe)-1)+Ci[P],u+=Pe}var et=x[Sn(t,u)&wt],vr=et>>4;et||fe(3),u+=et&15;var de=Lo[vr];if(vr>3){var Pe=gi[vr];de+=Sn(t,u)&(1<<Pe)-1,u+=Pe}if(u>a){c&&fe(0);break}l&&J(p+131072);var Fn=p+Qe;if(p<de){var $n=s-de,ro=Math.min(de,Fn);for($n+p<0&&fe(3);p<ro;++p)r[p]=n[$n+p]}for(;p<Fn;++p)r[p]=r[p-de]}}e.l=y,e.p=Ge,e.b=p,e.f=f,y&&(f=1,e.m=_,e.d=x,e.n=L)}while(!f&&(l||p<r.length));return p!=r.length&&o?xn(r,0,p):r.subarray(0,p)};var Fo=new F(0);var xi=(function(){function t(e,r){typeof e=="function"&&(r=e,e={}),this.ondata=r;var n=e&&e.dictionary&&e.dictionary.subarray(-32768);this.s={i:0,b:n?n.length:0},this.o=new F(32768),this.p=new F(0),n&&this.o.set(n)}return t.prototype.e=function(e){if(this.ondata||fe(5),this.d&&fe(4),!this.p.length)this.p=e;else if(e.length){var r=new F(this.p.length+e.length);r.set(this.p),r.set(e,this.p.length),this.p=r}},t.prototype.c=function(e){this.s.i=+(this.d=e||!1);var r=this.s.b,n=jo(this.p,this.s,this.o);if(this.ondata(xn(n,r,this.s.b),this.d),this.o=new F(n.buffer,n.byteOffset),this.s.b>262144){var i=this.o.subarray(this.s.b-32768,this.s.b);this.o.length>1048575&&(this.o=new F(524288)),this.o.set(i),this.s.b=32768}this.p=xn(this.p,this.s.p/8|0),this.s.p&=7},t.prototype.push=function(e,r){this.e(e),this.c(r)},t})();var $o=typeof TextDecoder<"u"&&new TextDecoder,Go=0;try{$o.decode(Fo,{stream:!0}),Go=1}catch{}var _i=65536;var ki=t=>[4096,16384,65536,262144].includes(t),Xs=new TextEncoder;var qe=512*1024,Ko=1024*1024*1024,Vo=16*1024*1024,Yo=4*1024*1024,Jo=8192,qo=new TextEncoder,_n=new TextDecoder("utf-8",{fatal:!0}),kn=t=>new DataView(t.buffer,t.byteOffset,t.byteLength),K=(t,e)=>t.getUint16(e,!0),se=(t,e)=>t.getUint32(e,!0),X=()=>Error("Unsupported or damaged ZIP. Use a standard single-volume ZIP with an ArcadeBridge export at its root.");async function mt(t,e,r){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(r)||e<0||r<0||e+r>t.size)throw X();let n=new Uint8Array(await t.slice(e,e+r).arrayBuffer());if(n.length!==r)throw X();return n}var Ho=Uint32Array.from({length:256},(t,e)=>{for(let r=0;r<8;r++)e=e&1?3988292384^e>>>1:e>>>1;return e>>>0});function Wo(t){let e=4294967295;for(let r of t)e=Ho[(e^r)&255]^e>>>8;return(e^4294967295)>>>0}async function Xo(t){if(t.size<22||t.size>Ko)throw Error("ZIP exceeds the 1 GiB local package limit.");let e=Math.max(0,t.size-65557),r=await mt(t,e,t.size-e),n=kn(r),i=-1;for(let P=r.length-22;P>=0;P--)if(se(n,P)===101010256&&P+22+K(n,P+20)===r.length){i=P;break}if(i<0||K(n,i+4)||K(n,i+6)||K(n,i+8)!==K(n,i+10))throw X();let s=K(n,i+10),a=se(n,i+12),o=se(n,i+16);if(!s||s>Jo||a>Yo||o+a!==e+i)throw X();let c=await mt(t,o,a),l=kn(c),f=0,u=null;for(let P=0;P<s;P++){if(f+46>c.length||se(l,f)!==33639248)throw X();let j=K(l,f+8),Fe=K(l,f+10),gr=se(l,f+16),$e=se(l,f+20),ce=se(l,f+24),ke=K(l,f+28),At=K(l,f+30),de=K(l,f+32),yr=K(l,f+34),wt=se(l,f+42),Ge=f+46+ke+At+de;if(!ke||Ge>c.length||yr!==0||wt>=o||$e===4294967295||ce===4294967295)throw X();let pe=c.subarray(f+46,f+46+ke),Qe="arcadebridge-game.abjs";if(pe.length===Qe.length&&pe.every((Pe,et)=>Pe===Qe.charCodeAt(et))){if(u||ce<16||ce>qe||$e>qe+65536||j&65||![0,8].includes(Fe))throw Error("ZIP must contain exactly one unencrypted, valid ArcadeBridge adapter (max 512 KiB) at its root.");u={flags:j,method:Fe,crc:gr,packed:$e,size:ce,off:wt,name:pe}}f=Ge}if(f!==c.length)throw X();if(!u)throw Error("ZIP is missing arcadebridge-game.abjs. Ask your AI tool for the ArcadeBridge export.");let{flags:p,method:y,crc:x,packed:_,size:L,off:J,name:ie}=u;if(J+30>o)throw X();let q=await mt(t,J,30),H=kn(q);if(se(H,0)!==67324752||K(H,6)!==p||K(H,8)!==y||K(H,26)!==ie.length||!(await mt(t,J+30,ie.length)).every((P,j)=>P===ie[j]))throw X();let v=J+30+ie.length+K(H,28);if(v+_>o||!(p&8)&&(se(H,14)!==x||se(H,18)!==_||se(H,22)!==L))throw X();let U=await mt(t,v,_),I=new Uint8Array(L),k=0,ae=!1;if(y===0){if(_!==L)throw X();I.set(U),k=L,ae=!0}else{let P=new xi((j,Fe)=>{if(k+j.length>L)throw X();I.set(j,k),k+=j.length,Fe&&(ae=!0)});for(let j=0;j<U.length;j+=16384)P.push(U.subarray(j,j+16384),j+16384>=U.length)}if(!ae||k!==L||Wo(I)!==x)throw X();return I}function Zo(t){if(!t||typeof t!="object"||Array.isArray(t)||Object.keys(t).some(n=>!["schema","title","source","stateBytes"].includes(n))||t.schema!=="arcadebridge-js-game-v1"||typeof t.title!="string"||t.title.trim()!==t.title||t.title.length<3||t.title.length>72||/[\u0000-\u001f\u007f]/.test(t.title)||typeof t.source!="string"||!t.source.trim()||t.source.length>qe-4096||!ki(Object.hasOwn(t,"stateBytes")?t.stateBytes:_i))throw Error("This game needs an ArcadeBridge-compatible export and a supported multiplayer state size.");let e={schema:t.schema,title:t.title,source:t.source};Object.hasOwn(t,"stateBytes")&&(e.stateBytes=t.stateBytes);let r=qo.encode(JSON.stringify(e));if(r.length>qe)throw Error("Game adapter exceeds 512 KiB");return{game:e,bytes:r}}async function Ei(t){if(!t||t.size<16)throw Error("Invalid local game file.");let e=t.name.toLowerCase().split(".").at(-1),r,n;if(e==="zip")r=_n.decode(await Xo(t));else if(["html","abjs","abgame"].includes(e)){let a=e==="html"?Vo:e==="abgame"?32768:qe;if(t.size>a)throw Error("File exceeds the "+Math.floor(a/1024)+" KiB limit for this format.");if(n=new Uint8Array(await t.arrayBuffer()),e==="html"){let o=[..._n.decode(n).matchAll(/<script type="application\/arcadebridge\+json" id="arcadebridge-game">([\s\S]*?)<\/script\s*>/gi)];if(o.length!==1)throw Error("HTML is missing its ArcadeBridge game data. Ask your AI tool for the compatible export.");if(o[0][1].length>qe)throw Error("Game adapter exceeds 512 KiB");r=o[0][1]}else r=_n.decode(n)}else throw Error("Choose a compatible HTML, ZIP, ABJS or ABGAME file.");let i;try{i=JSON.parse(r)}catch{throw Error("Invalid ArcadeBridge game data")}if(i?.schema==="arcadebridge-game-v1"&&e==="abgame")return{title:i.title,bytes:n,filename:"game.abgame"};let s=Zo(i);return{title:s.game.title,bytes:s.bytes,filename:"game.abjs"}}var Ce=new ht,Le=new ht,h=t=>document.getElementById(t),ee=null,ue=null;var Qo=null,Mi=!1,En=null;var es=!1,ts=0,rs=!1;var Z=null,Xe=!1,St=!1,B=!1,A=null,T=null,oe=!1,w=null,ns="",S=null,C=null,Q=null;var _e=null,b=null,N=!1,ir=null,O=0,M=!1,ye=!1,Y=null,kt=0,Et=0,Ze=0;var bt=null,he=null,te=null,hr=0,ze=!1,is={GENESIS:{accept:".gen,.md,.bin",text:"Sega Genesis raw cartridge files (.gen, .md, .bin)"},NES:{accept:".nes",text:"NES files (.nes)"},SNES:{accept:".sfc,.smc",text:"Super Nintendo files (.sfc, .smc)"},CREATOR:{accept:".html,.zip,.abjs,.abgame",text:"ArcadeBridge-compatible browser game (.html, .zip, .abjs, .abgame)"}};for(let t of document.querySelectorAll(".console-choice"))t.disabled||(t.dataset.supported="yes",t.onclick=()=>{if(t.dataset.localRoute){location.href=t.dataset.localRoute;return}if(t.dataset.demo){h("previewOnly").checked=!0,document.querySelector("[data-rom="+t.dataset.demo+"]").click(),h("gamePlayer").scrollIntoView({block:"start"});return}let e=is[t.dataset.platform];if(e){for(let r of document.querySelectorAll(".console-choice"))r.setAttribute("aria-pressed",String(r===t));h("rom").accept=e.accept,h("platformHint").textContent="Choose "+e.text+" from your device.",h("gamePlayer").scrollIntoView({block:"start"})}});
const bwNode=id=>h(id);
function bellwakePads(options={}){
 let selected='',engaged=false,waiting=false,asleep=false,active=new Map();
 const empty={device:null,axis:0,index:-1,mask:0,aux:0,bump:0,family:'pad',waiting:false};
 const family=id=>/dualshock|dualsense|playstation|054c|sony/i.test(id)&&!/xbox|nintendo|pro controller|057e|045e/i.test(id)?'ps':
   /nintendo|switch|joy.con|057e/i.test(id)?'switch':/xbox|xinput|045e/i.test(id)?'xbox':'pad';
 function axes(device,old){
  const x=Number(device.axes?.[0])||0,y=Number(device.axes?.[1])||0;
  // Hysteresis keeps a sprint alive over small movements. Bias shallow
  // diagonals toward straight travel, so a running throw stays horizontal.
  const press=(v,w,prev)=>Math.abs(v)>=(prev ? .32 : .49)&&Math.abs(v)>=Math.abs(w)*(prev ? .61 : .73);
  return (press(x,y,old&(x<0?1:2))?(x<0?1:2):0)|(press(y,x,old&(y<0?4:8))?(y<0?4:8):0)
 }
 function pause(){
  waiting=true;
  active.clear()
 }
 function lose(){
  const notify=engaged;
  selected='';engaged=false;pause();
  if(notify)options.lost?.()
 }
 function read(mode,devices,preference=-2,driving=false){
  if(!devices){
   try{devices=Array.from(navigator.getGamepads?.()||[])}catch{devices=[]}
  }
  const next=new Map();
  for(let pos=0;pos<devices.length;pos++){
   const device=devices[pos];if(!device||device.connected===false)continue;
   const index=Number.isInteger(device.index)?device.index:pos;
   if(preference!==-2&&index!==preference)continue;
   const learned=globalThis.crownPadProfile?.(device)||options.profile?.(device);
   if(!learned&&device.mapping!=='standard')continue;
   const key=index+'|'+(device.id||'')+'|'+(learned?'custom':'standard');
   const prev=active.get(key),axis=learned?0:axes(device,prev?.axis||0);
   const b=(i,name)=>learned?!!learned(name):!!(device.buttons?.[i]?.pressed||Number(device.buttons?.[i]?.value)>=.5);
   const dpad=(b(14,'left')?1:0)|(b(15,'right')?2:0)|(b(12,'up')?4:0)|(b(13,'down')?8:0);
   let mask=dpad||axis;
   if((mask&3)===3)mask&=~3;
   if((mask&12)===12)mask&=~12;
   const start=b(9,'start'),select=b(8,'select'),spin=b(1,'rightFace');
   const bump=Number(b(5,'r'))-Number(b(4,'l'));
   const aux=mode===1&&!driving?(select?72:bump<0?69:bump>0?70:0):0;
   mask|=(b(0,'bottom')?16:0)|(b(2,'leftFace')||b(3,'top')?32:0)|(spin||select?64:0)|(start?128:0);
   // Only an explicit shortcut may turn a spin into Reserve or Look.
   if(mode===1&&spin&&!aux&&!driving)mask&=~12;
   if(mode===1&&driving){
    if(b(4,'l'))mask|=64;if(b(5,'r'))mask|=32;
    if(b(6,'lt'))mask=(mask&~4)|8;if(b(7,'rt'))mask|=16
   }
   if(aux)mask=(mask&~79)|aux;
   const held=mask|(bump<0?256:bump>0?512:0);
   next.set(key,{key,device,index,axis,mask,aux,bump,held,family:family(device.id||''),edge:held&~(prev?.held||0)})
  }
  let chosen=next.get(selected);
  if(selected&&!chosen)lose();
  const list=[...next.values()];
  if(!chosen||!chosen.held)chosen=list.find(s=>s.edge)||chosen||list.find(s=>s.held)||list[0];
  active=next;
  if(!chosen)return {...empty,waiting};
  if(selected!==chosen.key){
   selected=chosen.key;engaged=false;
   options.connected?.(chosen.family,waiting)
  }
  if(asleep||waiting){
   if(!asleep&&!chosen.held)waiting=false;
   return {...chosen,mask:0,aux:0,bump:0,waiting}
  }
  if(chosen.held)engaged=true;
  return chosen
 }
 return {read,pause,blur(){asleep=true;pause()},focus(){asleep=false},
  disconnected(device){const last=active.get(selected);if(last&&last.index===device?.index)lose()}}
}
function bellwakePhone({canvas,unlock=()=>{},pause=()=>{},seat=0}){
 const host=document.createElement('div');
 host.id='bw-pad';host.hidden=true;host.setAttribute('role','group');
 host.setAttribute('aria-label','Touch controller');
 const icons={
  Boost:'M4 5l7 7-7 7M13 5l7 7-7 7',
  Both:'M5 10l7-7 7 7M5 20l7-7 7 7',
  Jump:'M5 13l7-8 7 8M12 6v14M6 20h12',
  Run:'M4 5l7 7-7 7M13 5l7 7-7 7',
  Spin:'M20 9c-2-6-12-7-15-1s1 12 7 12c4 0 7-3 6-6s-5-6-8-2M20 4v5h-5',
  Drift:'M3 20c0-4 14-6 14-10 0-2-4-3-8-4m4-3L8 6l4 4M11 21c3-2 10-5 10-9',
  Brake:'M7.5 6v12M16.5 6v12M4 4C0 9 0 15 4 20M20 4c4 5 4 11 0 16',
  Gas:'M4 12l8-7 8 7M4 20l8-7 8 7',
  Item:'M12 2l9 5v10l-9 5-9-5V7l9-5M3 7l9 5 9-5m-9 5v10',
  Back:'M4 11l8 8 8-8M12 5v14',
  Rear:'M2 12Q12-2 22 12 12 26 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  Pause:'M8 5v14M16 5v14',
  Off:'M8 18l11-11M11 7h8v8M4 11v9h9',
  Throw:'M4 19C5 11 10 6 20 6M14 2l6 4-5 6',
  Flap:'M4 18C1 10 11 11 21 4c-1 7-4 15-14 15m-4 2 10-8'
 };
 const svg=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='Pause'?4.5:2.4)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[n]||icons.Run)+'"/></svg>';
 const button=n=>'<button type="button" tabindex="-1" id="bw-'+n+'" data-pad="'+n+'"></button>';
 host.innerHTML='<div id="bw-stick-zone" data-pad="stick" aria-label="Drag to move"><div id="bw-stick"><div id="bw-knob"></div></div></div>'+
 '<div class="bw-rail">'+button('auto')+button('pause')+button('rear')+'</div>'+
 '<div class="bw-cluster">'+button('primary')+button('alt')+button('action')+button('combo')+'</div>';
 document.body.appendChild(host);
 const find=n=>host.querySelector('#bw-'+n);
 const zone=find('stick-zone'),ring=find('stick'),knob=find('knob');
 const set=(n,label,icon=label)=>{
  const btn=find(n);if(btn.dataset.text===label)return;
  btn.dataset.text=label;btn.setAttribute('aria-label',label);
  btn.innerHTML=(icon?svg(icon):'')+(label==='Pause'?'':'<span>'+label+'</span>')
 };
 set('pause','Pause');set('rear','Rear');set('combo','Boost + Jump','Both');
 let auto=true,visible=false,kart=false,game,joystick=null,steer=0,leftover=0;
 const fingers=new Map(),bindings=[];
 const coarse=matchMedia('(any-pointer:coarse)');
 const isTouch=()=>coarse.matches||navigator.maxTouchPoints>0;
 const player=()=>typeof seat==='function'?seat():seat;
 let pending=0,retap=0,last=0,dirty='';
 const on=(el,name,fn,opts)=>{el.addEventListener(name,fn,opts);bindings.push(()=>el.removeEventListener(name,fn,opts))};
 function refresh(){
  const p=game?.p?.[player()]||{},ride=p.ride||0;
  const px=kart?256:typeof hdCamera==='function'?p.x/16-hdCamera(game,p,512):Math.abs(p.x/16-p.home);
  host.classList.toggle('bw-edge',px<170);
  host.classList.toggle('bw-far',px>349||!kart&&px<170&&p.home>0);
  const reverse=kart&&[...fingers.values()].some(f=>f.n==='action'&&f.bits&8);
  const alt=kart?(auto?'Brake':'Drift'):p.carry?'Throw':!ride&&p.suit>=7&&p.suit<=9?['Fire','Lob','Ice'][p.suit-7]:['Boost','Ram','Dig',p.mouth?'Spit':'Catch'][ride]||'Boost';
  const primary=kart?(auto?'Drift':'Gas'):ride===3&&!p.ground?'Flap':'Jump';
  const act=kart?reverse?'Back':'Item':ride?'Off':'Spin';
  const key=primary+alt+act+auto;
  if(key===dirty)return;
  dirty=key;
  set('primary',primary);set('alt',alt);set('action',act);
  set('auto',auto?'Auto gas':'Manual','');
  find('auto').setAttribute('aria-pressed',String(auto));
  find('auto').setAttribute('aria-label',auto?'Automatic gas on. Switch to manual gas':'Manual gas on. Switch to automatic gas');
  host.classList.toggle('bw-kart',kart);host.classList.toggle('bw-reverse',!!reverse);
 }
 function clearStick(){
  joystick=null;leftover=steer=0;
  delete zone.dataset.held;
  ring.style.left=ring.style.top=knob.style.transform='';
 }
 function reset(){
  const ids=Array.from(fingers.keys());
  fingers.clear();pending=retap=last=0;clearStick();
  for(const id of ids)try{host.releasePointerCapture(id)}catch{}
  for(const el of host.querySelectorAll('button[data-held]'))delete el.dataset.held;
  dirty=''
 }
 function sync(s,open=true){
  game=s;
  const driving=!!s?.kart,show=!!(open&&isTouch()&&s?.m===1&&!s?.p?.[player()]?.out&&!document.hidden);
  if(driving!==kart||show!==visible){
   reset();kart=driving;visible=show;host.hidden=!visible;
   document.documentElement.classList.toggle('bw-playing',visible)
  }
  if(show)refresh()
 }
 function aim(e,first=false){
  const j=joystick;
  if(!j||j.id!==e.pointerId)return;
  let dx=e.clientX-j.x,dy=e.clientY-j.y;
  const raw=Math.hypot(dx,dy),radius=j.r;
  const length=Math.min(raw,radius);
  // Once the thumb reaches the rim the base follows. Reversing direction
  // never requires dragging all the way back across the original press.
  if(raw>radius){
   dx*=radius/raw;dy*=radius/raw;
   j.x=e.clientX-dx;j.y=e.clientY-dy
  }
  ring.style.left=(j.x-j.rect.left)+'px';ring.style.top=(j.y-j.rect.top)+'px';
  knob.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
  const x=Math.abs(dx),y=Math.abs(dy),before=j.bits;
  const inDead=length<(before?.12:.19)*radius;
  const xAxis=!inDead&&x>y*(kart?.4:before&3?.44:.56);
  const yAxis=!inDead&&(kart?dy>radius*.45&&dy>x*1.12:y>x*(before&12?.63:.83));
  j.bits=(xAxis?dx<0?1:2:0)|(yAxis?dy<0?4:8:0);
  steer=kart&&xAxis?Math.min(1,.24+x/radius):0;
  if((before&3)!==(j.bits&3))leftover=steer?1-steer:0;
  if(!kart&&j.bits&4&&!(before&4))pending|=4
 }
 function mark(n,held){
  if(held)find(n).dataset.held='1';else delete find(n).dataset.held
 }
 function changed(){
  for(const n of ['primary','alt','action','rear','combo']){
   mark(n,[...fingers.values()].some(f=>f.n===n||f.extra===n))
  }
  refresh()
 }
 function latch(bits){
  // Preserve taps shorter than a simulation tick, but never replay a hold.
  const old=bits&last&80;
  if(old)retap|=old;
  pending|=bits&124
 }
 function move(e){
  const f=fingers.get(e.pointerId);if(!f)return;
  e.preventDefault();
  if(f===joystick){aim(e);return}
  let bits=f.start,extra='';
  if(kart&&f.n==='action'){
   if(e.clientY-f.y>Math.max(18,f.size*.32))bits|=8
  }else if(!kart&&f.n==='alt'||kart&&!auto&&f.n==='primary'){
   const el=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-pad]');
   const n=host.contains(el)?el?.dataset.pad:'';
   if(!kart&&(n==='primary'||n==='combo')){extra=n;bits|=16}
   if(kart&&n==='alt'){extra=n;bits|=32}
   if(kart&&n==='action'){extra=n;bits|=64}
  }
  if(bits===f.bits)return;
  const gain=bits&~f.bits;
  if(gain)latch(gain);
  f.bits=bits;f.extra=extra;changed()
 }
 function press(e){
  if(!visible||e.button!==0||fingers.has(e.pointerId))return;
  const node=e.target.closest?.('[data-pad]'),n=node?.dataset.pad;if(!n)return;
  e.preventDefault();e.stopPropagation();unlock();
  const id=e.pointerId,x=e.clientX,y=e.clientY;
  if(n==='pause'){reset();pause();return}
  if(n==='auto'){
   if(!kart)return;
   auto=!auto;
   for(const [key,value] of fingers)if(value.n==='primary'||value.n==='alt')fingers.delete(key);
   pending&=~56;retap&=~56;changed();return
  }
  if(n==='stick'&&joystick)return;
  try{host.setPointerCapture(id)}catch{}
  if(n==='stick'){
   const rect=zone.getBoundingClientRect();
   const r=ring.offsetWidth*.33;
   joystick={id,n,x,y,rect,r,bits:0};
   fingers.set(id,joystick);zone.dataset.held='1';
   aim(e,true);return
  }
  const start={combo:kart?0:48,primary:kart&&auto?32:16,alt:kart&&auto?8:32,action:64,rear:4}[n];
  if(!start)return;
  fingers.set(id,{id,n,start,bits:start,x,y,size:node.offsetWidth});
  latch(start);changed()
 }
 function lift(e){
  const f=fingers.get(e.pointerId);if(!f)return;
  fingers.delete(e.pointerId);
  if(f===joystick)clearStick();
  else if(e.type==='pointerup'&&kart&&(f.bits&72)===72)pending|=8;
  if(e.type!=='pointerup'){
   pending&=~f.bits;retap&=~f.bits
  }
  changed()
 }
 function read(s=game){
  if(!visible||!s||s.m!==1||document.hidden||!!s.kart!==kart)return 0;
  let mask=pending;
  pending=retap;retap=0;
  for(const f of fingers.values())mask|=f.bits;
  mask&=~pending;
  if(kart){
   // Feather the existing 60 Hz steering input for gentle thumb movement.
   // Full throw still reaches the exact same steering lock as the D-pad.
   if(steer&&steer<1&&!(mask&32)){
    leftover+=steer;
    if(leftover>=.99999)leftover-=1;else mask&=~3
   }
   if(auto&&s.t>=-87&&(!(mask&8)||(mask&64)||(last&64)))mask|=16;
   if(mask&8)mask&=~4
  }else if(mask&64)mask&=~12;
  last=mask;return mask
 }
 on(host,'contextmenu',e=>e.preventDefault());
 on(host,'pointerdown',press,{passive:false});
 on(host,'pointermove',move,{passive:false});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])on(host,name,lift);
 for(const name of ['blur','orientationchange','pagehide'])on(window,name,reset);
 on(document,'visibilitychange',reset);
 // Pointer handlers own every gameplay press and release. Cancel only the
 // browser's default gesture. Never wait for a second tap or eat a finger.
 const solo=canvas.id==='game'&&!!canvas.closest('#frame');
 const guard={capture:true,passive:false};
 function preventGameZoom(e){
  if(!solo && e.type==='touchend' && e.currentTarget===canvas)return;
  if(solo&&e.target?.closest?.('dialog,#bw-full'))return;
  if(e.type==='touchmove'&&e.touches.length<2)return;
  if(e.cancelable)e.preventDefault()
 }
 // The standalone screen includes its safe-area gutters. An online room
 // shares a page with forms, so guard only the canvas and thumb controls.
 for(const surface of solo?[document]:[canvas,host]){
  for(const name of ['touchend','touchmove','dblclick','gesturestart','gesturechange','gestureend'])
   on(surface,name,preventGameZoom,guard)
 }
 // Preserve iOS Web Audio activation even when the synthetic click is gone.
 on(canvas,'touchend',()=>unlock(),{passive:true});
 on(host,'touchend',()=>unlock(),{passive:true});
 return {read,reset,sync,get enabled(){return visible},get available(){return isTouch()},get auto(){return auto},
  dispose(){reset();for(const off of bindings)off();host.remove();document.documentElement.classList.remove('bw-playing')}
 }
}
function capacityThumb({canvas,meta,running,unlock,pause,latch,clearClassic}){
  const landscape=matchMedia('(orientation:landscape)');
  let pad,active=false,held=0,marks=[],remoteFrame=0;
  const show=value=>{
    if(active===value)return;
    active=value;
    document.body.classList.toggle('bellwake-thumb',active);
    held=0;
    if(active)clearClassic();
    else if(marks.length){
      latch().ack({tokens:marks});
      marks=[];
    }
  };
  function reset(){
    pad?.reset();
    pad?.sync(meta()?.state,false);
    show(false);
  }
  function dispose(){
    reset();
    pad?.dispose();
    pad=null;
  }
  const inRoom=data=>!!(running()&&landscape.matches&&!document.hidden&&
    data&&(data.seat===0||data.seat===1));
  function sync(){
    const data=meta(),live=inRoom(data);
    if(live&&!pad){
      pad=bellwakePhone({canvas,unlock,seat:()=>meta()?.seat??0,pause:()=>{
        if(active&&inRoom(meta()))pause();
      }});
      // Keep the controller inside the browser fullscreen element too.
      canvas.closest('#monitor').appendChild(document.getElementById('bw-pad'));
    }
    pad?.sync(data?.state,live);
    show(!!(live&&pad?.available&&pad.enabled));
    // Touch button labels also apply to briefings and the pause panel. The
    // canvas never draws a second set of gameplay controls under the pad.
    const touch=!!(active||live&&pad?.available&&data.state.m!==1);
    return {touch,thumb:active,gasAuto:!!(active&&data.state.kart&&pad.auto)};
  }
  function sample(mask){
    remoteFrame=0;
    const data=meta(),state=data?.state;
    const local=!!(active&&pad?.enabled&&inRoom(data));
    const room=running()&&state&&data.seat!=null&&!document.hidden;
    if(!local&&!room)return mask;
    if(globalThis.crownControls?.blocked()){held=0;return 0}
    const map=state.m===0&&state.map===1||state.m===1&&state.p?.[data.seat]?.out;
    const remote=globalThis.crownControls?.read(map?'map':state.m===0?'title':state.m===1?(state.kart?'kart':'play'):state.m===3?'pause':'menu')||0;
    remoteFrame=remote;
    const value=((local?pad.read():0)|remote)&255;
    const edge=value&~held;
    held=value;
    if(edge){
      const input=latch(),existing=new Map(input.sample(0).tokens);
      let pressed=0;
      for(let bit=1;bit<=128;bit*=2){
        if((edge&bit)&&!existing.has(bit)){input.press(bit);pressed|=bit}
      }
      const prior=new Map(marks);
      marks=input.sample(0).tokens.filter(([bit,stamp])=>(pressed&bit)||prior.get(bit)===stamp);
    }
    return mask|value;
  }
  // A hidden tab, a rotation or loss of focus must not carry a pointer into
  // the next course. A later real display frame may enable controls again.
  window.addEventListener('blur',reset);
  window.addEventListener('orientationchange',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  landscape.addEventListener?.('change',()=>{if(!landscape.matches)reset()});
  return {sync,sample,reset,dispose,remote:()=>remoteFrame};
}
function createBellwake(pin) {
  let active=null, moduleRequest=null;
  const shortcuts=new Set();
  let queuedAux=0,retryAux=null;
  let controller=null, preferred='', returning='', padInput;
  window.addEventListener('cs-settings-open',()=>{if(active){resetPad();phone.reset();unlock()}});
  const plate=bwNode('cs-plate');
  const reveal=()=>{if(plate&&!plate.hidden)plate.hidden=true};
  const screen=bwNode('canvas'), oldRendering=screen.style.imageRendering, oldFit=screen.style.objectFit;
  const hasAudio=!!(window.AudioContext||window.webkitAudioContext);
  const muted=()=>!ve||!N||document.hidden;
  const pinned=()=>!!active;
  const phone=capacityThumb({canvas:screen,meta:()=>active?.latest?.meta,
    running:()=>!!(active?.art&&N&&S&&!S.local),unlock,pause:()=>tap(128),
    latch:()=>Ce,clearClassic:()=>Nn()});
  const loadButton=bwNode('bellwakeLoad'),soloLink=bwNode('bellwakeSolo');
  const soloHome=soloLink.parentNode;
  const roomIntent=()=>location.hash.startsWith('#room=')||
    ['quickCode','code','answerCode'].some(id=>bwNode(id).value.trim());
  // A file or another game can be selected while the host worker starts.
  let selected=false;
  const choseGame=()=>{selected=true};
  window.addEventListener('arcadebridge:creator-game',choseGame);
  bwNode('rom').addEventListener('change',choseGame);
  for(const el of document.querySelectorAll('.console-choice,.rom-option,#fixture'))
    el.addEventListener('click',choseGame);
  function autoPreview(){
    if(!T||T.closed||selected||active||oe||N||S||loadButton.disabled||
       !document.body.classList.contains('bellwake-route')||location.hash||roomIntent())return;
    for(const key of new URLSearchParams(location.search).keys())
      if(key!=='v'&&key!=='release'&&!key.startsWith('utm_'))return;
    loadButton.click();
  }
  loadButton.onclick=async()=>{
    if(M||b||te||Y||B||A||ne.active())return;
    if(plate)plate.dataset.busy='true';
    bwNode('previewOnly').checked=true;
    await cr(async()=>{
      const url=new URL(pin.adapter,import.meta.url);
      const res=await fetch(url,{mode:'same-origin',redirect:'error',integrity:pin.adapterSri});
      if(!res.ok)throw Error('Crownstomp is unavailable on this host. Choose the supplied ABJS file.');
      // Reuse the exact browser file parser, then the normal worker loader.
      const file=new File([await res.arrayBuffer()],'Bellwake.abjs',{type:'application/json'});
      const {bytes}=await Ei(file);
      return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
    },'Bellwake','Bellwake.abjs');
    if(active&&bwNode('quickCode').value.trim())bwNode('quickJoin').scrollIntoView({block:'center'});
    else if(active)bwNode('gamePlayer').scrollIntoView({block:'start'});
    else if(plate)delete plate.dataset.busy;
  };
  function loaded() {
    document.body.classList.toggle('bellwake-ready',!!active);
    document.querySelector('.keyguide h2').textContent=active?'Your controls':'Player 1 / online controller';
    document.querySelector('label[for="pad"]').textContent=active?'Controller on this device':'Player 1 controller';
    document.body.classList.toggle('bellwake-route',!!active);
    if(!active)return false;
    // Keep the solo route beside the room controls when the banner collapses.
    loadButton.after(soloLink);
    bwNode('gameLabel').textContent="Crownstomp";
    bwNode('romInfo').textContent='Crownstomp is ready. Invite another player below.';
    bwNode('seatLabel').textContent='PREVIEW';
    g(bwNode('quickCode').value.trim()?'Crownstomp is ready. Choose Join Room to accept the invitation.':
      'Create a room or enter your friend’s code. Both players choose Ready to play.');
    return true;
  }
  // Reuse the browser's module map after native Subresource Integrity has
  // authenticated the script. Failed integrity never reaches import().
  function getArt() {
    if (!moduleRequest)moduleRequest=new Promise((ok,bad)=>{
      const loader=document.createElement('script');
      if (!('integrity' in loader))return bad(Error('Script integrity unavailable'));
      const url=new URL(pin.src,import.meta.url);
      if(url.origin!==location.origin)return bad(Error('Renderer must share the site origin'));
      loader.type='module';loader.crossOrigin='anonymous';
      loader.integrity=pin.integrity;loader.src=url.href;
      loader.onerror=()=>{loader.remove();bad(Error('Could not verify Crownstomp presentation'))};
      loader.onload=()=>{loader.remove();ok(import(url.href))};
      document.head.append(loader);
    });
    return moduleRequest;
  }
  function dispose(art) {
    try{art?.mute?.(true)}catch{}
    try{art?.dispose?.()}catch{}
  }
  function stopPreview(slot) {
    if(slot.idleFrame!==undefined)cancelAnimationFrame(slot.idleFrame);
    slot.idleFrame=undefined;
  }
  function previewClock(slot){
    if(slot!==active||!slot.art||document.hidden||slot.idleFrame!==undefined||
       slot.latest.meta.seat!==null||slot.latest.meta.state.m!==0)return;
    // A room has no sim ticks before both players are ready. Animate only
    // the local display, using the normal in-flight paint limit for workers.
    let prior=performance.now(),last=0,offset=slot.reel||0;
    function next(now){
      slot.idleFrame=undefined;
      if(slot!==active||!slot.art||document.hidden||slot.latest.meta.seat!==null||
         slot.latest.meta.state.m!==0)return;
      const ticks=Math.floor((now-prior)*.06);
      if(ticks-last>=2){
        last=ticks;
        const {meta,pixels,w,h}=slot.latest;
        const preview={...meta.state,t:(meta.state.t+ticks)%3600};
        if(slot.reel!==1440){
          slot.reel=Math.min(1440,offset+ticks);
          if(slot.reel<1440)preview.reel=slot.reel;
        }
        try{slot.art.draw(preview,null,{labels:'host',preview:true})}
        catch(error){fallback(slot,error);$i(pixels,w,h,meta);return}
      }
      slot.idleFrame=requestAnimationFrame(next);
    }
    slot.idleFrame=requestAnimationFrame(next);
  }
  function release(slot) {
    phone.dispose();
    stopPreview(slot);
    dispose(slot.art);
    slot.art=null;
    if(slot.raf!==undefined)cancelAnimationFrame(slot.raf);
    screen.style.imageRendering=oldRendering;
    screen.style.objectFit=oldFit;
    screen.style.cursor='';
  }
  function clear() {
    if (!active)return;
    const slot=active;
    active=null;reveal();
    soloHome.prepend(soloLink);
    document.body.classList.remove('bellwake-ready');
    controller=padInput=null;preferred=returning='';queuedAux=0;retryAux=null;shortcuts.clear();
    release(slot);
  }
  function fallback(slot,error) {
    if(active!==slot||slot.failed)return;
    slot.failed=true;reveal();
    release(slot);
    console.warn('Crownstomp HD unavailable. Using the Creator display.',error);
    Me();
  }
  // Keep input and the original simulation independent from expensive paints.
  // One pending paint and the newest replacement bound the memory and latency.
  function threaded(slot,module) {
    if(!window.OffscreenCanvas||!window.createImageBitmap||!module.bellwakeSound)return null;
    return new Promise((ok,fail)=>{
      const audio=module.bellwakeSound();
      if(!audio){ok(null);return}
      const worker=new Worker(new URL(pin.src,import.meta.url),{type:'module',name:'bellwake-art'});
      let pending=false,next=null,ready=false,closed=false;
      const timer=setTimeout(()=>stop(Error('Display startup timed out')),10000);
      function close(){
        if(closed)return;
        closed=true;clearTimeout(timer);
        worker.terminate();
        audio.dispose();
      }
      function stop(error){
        if(closed)return;
        close();
        if(!ready){fail(error);return}
        if(active!==slot)return;
        fallback(slot,error);
        const {meta,pixels,w,h}=slot.latest;
        $i(pixels,w,h,meta);
      }
      function send(){
        if(!pending&&next&&!closed){
          pending=true;
          worker.postMessage(next);
          next=null;
        }
      }
      worker.onerror=event=>{event.preventDefault();stop(Error('Display worker unavailable'))};
      worker.onmessageerror=()=>stop(Error('Invalid display message'));
      worker.onmessage=({data})=>{
        try{
          if(data.op==='ready'){
            ready=true;clearTimeout(timer);
            ok({
              threaded:true,
              draw(state,seat,flags){
                audio.frame(state,seat);
                next={op:'draw',state,seat,touch:!!flags?.touch,thumb:!!flags?.thumb,gasAuto:!!flags?.gasAuto,w:flags?.w||1920,h:flags?.h||1080,wing:flags?.wing||0};
                send();
              },
              hit(x,y,seat,mode){worker.postMessage({op:'hit',x,y,seat,mode})},
              mute:audio.mute,unlock:audio.unlock,adjust:audio.adjust,info:audio.info,dispose:close
            });
          }else if(data.op==='frame'){
            try {
              const dims=slot.displayFlags||{w:1920,h:1080};
              if(active===slot&&slot.latest.meta.seat===data.seat&&
                 data.image.width===dims.w&&data.image.height===dims.h){
                fitMonitor(dims);Rn.drawImage(data.image,0,0);reveal();
              }
            }finally{data.image.close()}
            pending=false;send();
          }else if(data.op==='hit'){
            if(active!==slot||!N||document.hidden)return;
            const {state,seat}=slot.latest.meta;
            if(seat===data.seat&&data.mode===state.m&&validButton(data,seat,state.m))tap(data.code);
          }else stop(Error('Could not render this frame'));
        }catch(error){stop(error)}
      };
      worker.postMessage({op:'setup'});
    });
  }

  async function attach(slot) {
    try {
      const module=await getArt();
      if(active!==slot)return;
      let art;
      try{art=await threaded(slot,module)}catch{ /* Standard canvas path below */ }
      if(!art)art=await module.attachBellwake(screen);
      if(active!==slot){dispose(art);return}
      slot.art=art;
      if(art.info&&art.adjust){
        const mix=art.info();
        for(const [control,part] of [['bwMusic','music'],['bwFx','effects']]){
          const input=bwNode(control),output=bwNode(control+'Value');
          input.value=mix[part];output.value=mix[part]+'%';
          input.oninput=()=>{
            if(active!==slot)return;
            unlock();
            art.adjust(part,Number(input.value));
            output.value=input.value+'%'
          }
        }
      }
      if(!['draw','unlock','mute','dispose'].every(name=>typeof art?.[name]==='function'))
        throw Error('Unexpected renderer interface');
      sync();
      if(!slot.art)return;
      // Show the newest checked preview, even if no player has started.
      const {meta,pixels,w,h}=slot.latest;
      $i(pixels,w,h,meta);
    } catch(error){fallback(slot,error)}
  }
  function fitMonitor(dims){if(screen.width!==dims.w||screen.height!==dims.h) {
        screen.width=dims.w;screen.height=dims.h;
        screen.style.imageRendering='auto';
        screen.style.objectFit='contain';
        bwNode('empty').hidden=true;
        Me();
      }}
  function render(meta,pixels,w,h) {
    if (!(ee==='CREATOR'&&w===512&&h===288&&meta?.pin===pin.game&&
        (meta.seat===null||meta.seat===0||meta.seat===1)&&
        meta.state&&Number.isInteger(meta.state.m))) {
      clear();
      return false;
    }
    const first=!active;
    const slot=active??={art:null,failed:false,muted:null,unlocked:false,reel:roomIntent()?1440:0};
    if(meta.seat==null)slot.centered=false;
    else if(!slot.centered){
      slot.centered=true;
      requestAnimationFrame(()=>{if(active===slot&&slot.latest?.meta?.seat!=null&&!document.fullscreenElement)screen.scrollIntoView({block:'center',inline:'nearest'})});
    }
    slot.latest={meta,pixels,w,h};
    if(meta.seat===null)slot.preview=slot.latest;
    else {slot.reel=1440;stopPreview(slot)}
    if(first)attach(slot);
    if(!slot.art)return false;
    try {
      if(slot.muted!==muted())sync();
      if(!slot.art)return false;
      // The stock canvas is already a 2D surface with alpha disabled.
      // Draw directly to it. Never copy a second full-resolution frame.
      const mobile=phone.sync();
      const dims=(function fitLiftPhone(width,height,thumb){
  let w=1920,h=1080;
  if(thumb&&height>0&&width/height>16/9){
    w=Math.min(2560,Math.round(h*width/height));
    h=Math.max(1,Math.round(w*height/width));
  }
  return {w,h,wing:Math.max(0,144*w/h-256)};
})(innerWidth,innerHeight,mobile.thumb);
      slot.displayFlags={...mobile,...dims};
      if(!slot.art.threaded)fitMonitor(dims);
      if(slot.art.threaded||!N||meta.seat===null){
        if(slot.raf!==undefined)cancelAnimationFrame(slot.raf);
        slot.raf=undefined;
        paint(slot);
      }else if(slot.raf===undefined){
        // Fold rollback corrections into the next paint. Network packets,
        // controller samples and the simulation keep their original cadence.
        slot.raf=requestAnimationFrame(()=>{
          slot.raf=undefined;
          if(active!==slot||!slot.art)return;
          try{paint(slot)}catch(error){
            fallback(slot,error);
            const {meta,pixels,w,h}=slot.latest;
            $i(pixels,w,h,meta);
          }
        });
      }
      return true;
    } catch(error){fallback(slot,error);return false}
  }
  function paint(slot) {
    const {meta}=slot.latest;
    const show=meta.seat===null&&slot.reel!==1440;
    slot.art.draw(show?{...meta.state,reel:slot.reel||0}:meta.state,meta.seat,{labels:'host',preview:meta.seat===null,...slot.displayFlags});
    if(!slot.art.threaded)reveal();
    if(meta.seat===null)previewClock(slot);
  }
  function status() {
    if(!active)return false;
    const button=bwNode('soundToggle'),has=!!active.art&&hasAudio;
    button.disabled=!has;
    button.setAttribute('aria-pressed',String(has&&ve));
    button.textContent=!has?'Sound unavailable':!ve?'Muted':active.unlocked?'Sound on':'Enable sound';
    bwNode('rasterLabel').textContent=active.failed?'CREATOR DISPLAY':active.art?'CROWNSTOMP HD':'LOADING CROWNSTOMP HD';
    return true;
  }
  function sync() {
    const slot=active;
    if(!slot?.art)return;
    try {
      const off=muted();
      if(slot.muted!==off){slot.art.mute(off);slot.muted=off}
      status();
    } catch(error){fallback(slot,error)}
  }
  function unlock() {
    const slot=active;
    if(!slot?.art||!hasAudio||!ve||document.hidden)return;
    try {
      const result=slot.art.unlock();
      slot.unlocked=result!==false;
      if(result?.catch)result.catch(()=>{slot.unlocked=false;if(active===slot)status()});
    }catch{slot.unlocked=false}
    status();
  }
  function stopped(){
    phone.reset();
    sync();
    if(active){resetPad();padInput?.pause();shortcuts.clear()}
    const preview=active?.preview;
    if(preview&&active.latest!==preview)$i(preview.pixels,preview.w,preview.h,preview.meta);
  }
  function toggle() {
    if(!active)return false;
    if(active.art&&hasAudio){
      if(!ve||active.unlocked)ve=!ve;
      if(ve)unlock();
      sync();
      if(N)screen.focus({preventScroll:true});
    }
    return true;
  }
  for(const type of ['pointerup','keydown','click'])document.addEventListener(type,event=>{
    if(!event.isTrusted||event.repeat||!active?.art||event.target===bwNode('soundToggle'))return;
    if(!active.unlocked||event.target===bwNode('ready'))unlock();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(active&&document.hidden){active.unlocked=false;stopPreview(active)}
    else if(active)previewClock(active);
    sync();
  });
  // Skip only this browser's unseated preview, even if the art is still loading.
  const endIntro=()=>{
    if(active?.latest?.meta?.seat!==null||active.reel===1440)return false;
    active.reel=1440;
    return true;
  };
  for(const id of ['quickHost','quickJoin','host','join','connectAnswer','ready'])
    bwNode(id).addEventListener('click',endIntro);
  for(const id of ['quickCode','code','answerCode'])
    bwNode(id).addEventListener('input',endIntro);
  window.addEventListener('hashchange',()=>{
    if(!T||T.closed||N||S||b||te||Y||B||A||!document.body.classList.contains('bellwake-route'))return;
    if(receiveRoomLink()){endIntro();R()}
  });
  window.addEventListener('keydown',event=>{
    if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||
       event.target?.closest?.('input,textarea,select,button,summary,a,dialog,[contenteditable]'))return;
    if(['Enter','Space','Escape'].includes(event.code)&&endIntro())event.preventDefault();
  });
  window.addEventListener('pagehide',clear);
  window.addEventListener('blur',()=>{
    if(active){padInput?.blur();resetPad();shortcuts.clear()}
  });
  window.addEventListener('focus',()=>padInput?.focus());
  window.addEventListener('gamepaddisconnected',event=>padInput?.disconnected(event.gamepad));
  bwNode('pad').addEventListener('change',()=>{
    if(active){preferred=returning='';resetPad();padInput?.pause()}
  });
  // The host captures each finger on the button where it landed. A Run
  // thumb may press Jump as well by rolling over it. Use the existing
  // contact map and edge queue so the host releases both bits on lift.
  const actions=document.querySelector('.touchpad .actionpad');
  const jumpButton=actions?.querySelector('button[data-mask="16"]');
  actions?.addEventListener('pointerdown',event=>{
    if(!inLevel()||event.target.dataset.mask!=='32')return;
    const finger=Ne.get(event.pointerId);
    if(finger?.bit===32)finger.bellwakeRun=true;
  });
  actions?.addEventListener('pointermove',event=>{
    if(!active||!jumpButton)return;
    const finger=Ne.get(event.pointerId);
    if(!finger?.bellwakeRun)return;
    const r=jumpButton.getBoundingClientRect();
    const jump=inLevel()&&event.clientX>=r.left&&event.clientX<r.right&&
      event.clientY>=r.top&&event.clientY<r.bottom;
    const bit=jump?48:32;
    if(finger.bit!==bit){finger.bit=bit;pr()}
  });
  const shortcutKeys={KeyQ:69,KeyE:70,KeyV:72,KeyB:48,Space:16};
  const extraKey=e=>shortcutKeys[e.key===' '||e.key==='Spacebar'||e.keyCode===32?'Space':e.code];
  function tap(code){
    if(code===80){
      if(!onMap())return;
      shortcuts.add(code);
    }else if(code===69||code===70||code===72)queuedAux=code;
    for(const bit of [1,2,4,8,16,32,64,128])if(code&bit)Ce.press(bit);
  }
  window.addEventListener('keydown',event=>{
    const code=event.code==='KeyL'?80:extraKey(event);
    if(!code||!(code===80?onMap():inLevel())||event.altKey||event.metaKey||event.ctrlKey||event.isComposing)return;
    if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    if(code===16&&event.target?.closest?.('button,summary,a[href]'))return;
    event.preventDefault();
    if(!event.repeat){if(code!==80)shortcuts.add(code);tap(code)}
  });
  window.addEventListener('keyup',event=>shortcuts.delete(extraKey(event)));
  // Route menu clicks to this device's own input queue. No state writes.
  function validButton(button,seat,mode) {
    // The locker and 12 stage targets belong to the selected seat on the map.
    const selectStage=onMap()&&(mode===0||button?.code===80)&&
      [80,96,97,98,100,101,102,104,105,106,112,113,114].includes(button?.code);
    return !!button&&([1,2,4,8,16,32,64,128].includes(button.code)||mode===1&&button.code===72||selectStage)&&
      (button.id===seat||mode===4&&button.code===16);
  }
  function hit(event,clicked=false) {
    const slot=active;
    if(!slot?.art||!N||S?.local||document.hidden)return;
    const {seat,state}=slot.latest.meta;
    if(seat!==0&&seat!==1)return;
    const box=screen.getBoundingClientRect();
    const scale=Math.min(box.width/512,box.height/288);
    if(!(scale>0))return;
    const x=(event.clientX-box.left-box.width/2)/scale+256;
    const y=(event.clientY-box.top-box.height/2)/scale+144;
    if(x<0||x>=512||y<0||y>=288)return;
    if(slot.art.threaded){
      if(clicked){slot.art.hit(x,y,seat,state.m);return}
      return state.m!==1||state.p?.[seat]?.out||x>480&&y<(state.p[seat].stock?53:30);
    }
    const button=slot.art.pick?.(x,y);
    if(validButton(button,seat,state.m))return button.code;
  }
  screen.addEventListener('click',event=>{
    if(!event.isTrusted||!active)return;
    if(active.latest.meta.seat===null){
      if(endIntro())return;
      bwNode('onlinePlay').scrollIntoView({block:'start'});
      return;
    }
    const code=hit(event,true);
    if(code)tap(code);
  });
  screen.addEventListener('pointermove',event=>{
    if(active)screen.style.cursor=hit(event)?'pointer':'';
  });

  // Keep one local controller on each device, regardless of online seat.
  // All game actions still use the host edge queue and mask checks.
  function inLevel(){
    return !!(active&&N&&!S?.local&&active.latest.meta.seat!==null&&active.latest.meta.state.m===1&&!onMap());
  }
  function onMap(){
    const meta=active?.latest?.meta;
    return !!(N&&!S?.local&&!document.hidden&&meta&&meta.seat!==null&&(meta.state.m===0&&meta.state.map===1||meta.state.m===1&&meta.state.p?.[meta.seat]?.out));
  }
  function resetPad(){
    controller=null;queuedAux=0;retryAux=null;
    shortcuts.delete(80);
    Re[0]=0;
    Ce.clear();
  }
  function profile(device){
    const keys=ne.getProfile(device)?.bindings;
    if(!keys)return null;
    const held=name=>Ao(keys[name],device);
    // ArcadeBridge has four optional bindings. An eight-control profile
    // keeps its original Select as Spin and can still use the old chords.
    if(!keys.rightFace&&inLevel()&&held('select')){
      return name=>{
        if(name==='rightFace')return true;
        if(name==='select')return held('down');
        if((name==='l'||name==='r')&&!keys[name])return held('up')&&held(name==='l'?'left':'right');
        return held(name)
      }
    }
    return held;
  }
  function assign(devices){
    if(!active)return fi(devices,be,vt,ne.usable);
    padInput??=bellwakePads({profile,lost(){
      if(controller?.device)returning=De(controller.device);
      resetPad();
    }});
    let preference=be[0];
    if(preference>=0){
      // A Bluetooth reconnect can reuse another device's old index.
      // Never silently bind a different model in manual selection mode.
      const chosen=devices.find(device=>device.index===preference);
      if(!preferred&&chosen)preferred=De(chosen);
      if(preferred&&(!chosen||De(chosen)!==preferred)){
        const matches=devices.filter(device=>De(device)===preferred);
        if(matches.length===1){
          preference=be[0]=matches[0].index;
          In='';
        }else preference=-1;
      }
    }
    const prior=controller?.mask||0,wasLocker=controller?.locker;
    controller=padInput.read(onMap()?0:active.latest.meta.state.m,devices,preference,!!active.latest.meta.state.kart);
    if(globalThis.crownControls?.blocked()){controller={...controller,mask:0,aux:0,bump:0,edge:0};padInput.pause();return [null,null]}
    if(!controller.device)return [null,null];
    // If auto-detect already found an idle spare pad when the old one
    // disconnected, still require release on the returning device.
    if(returning){
      const back=devices.find(device=>De(device)===returning);
      if(back===controller.device){
        if(controller.held)controller={...controller,mask:0,aux:0,waiting:true};
        else returning='';
      }else if(back&&!bellwakePads({profile}).read(0,[back]).held)returning='';
    }
    // Translate a fresh bumper only on an active map. Releasing another
    // button, switching screens or reconnecting cannot manufacture an edge.
    if(onMap()&&!controller.waiting&&controller.bump&&!controller.mask&&
       (controller.edge&768||wasLocker)){
      controller={...controller,mask:80,locker:true};
    }
    // Retain a dedicated shoulder/Select pulse even when the hardware
    // has gone neutral again before the next simulation input sample.
    if(inLevel()&&controller.aux&&(controller.mask&~prior&controller.aux))queuedAux=controller.aux;
    if(!N&&!document.hidden&&!ne.active()&&bwNode('ready').disabled&&
       (controller.mask&~prior&144))endIntro();
    if(!N&&!document.hidden&&!ne.active()&&!bwNode('ready').disabled&&
       (controller.mask&~prior&128)){
      padInput.pause();
      controller={...controller,mask:0,aux:0,waiting:true};
      bwNode('ready').click();
    }
    return [controller.index,null];
  }
  function pad(device,index) {
    if(!active)return ne.mask(device,ee,ui);
    return index===0&&device&&!document.hidden?controller.mask:0;
  }
  function chord(mask,index) {
    // Apply the directional part again after the controller, key and touch
    // edges merge. A held opposite direction cannot cancel an intentional peek.
    // Preserve the private locker command even if a held action would
    // otherwise turn 80 into a valid tap on a different map position.
    if(index!==0||!active)return mask;
    if(globalThis.crownControls?.blocked())return 0;
    const remote=phone.remote();
    if(onMap()&&(remote&240)===80)return 80;
    if(inLevel()&&!active.latest.meta.state.kart&&(remote&252)===72)return (mask&~15)|72;
    const pulse=queuedAux;queuedAux=0;
    if(shortcuts.delete(80)||controller?.locker)return onMap()?80:mask&~80;
    if(!inLevel()){retryAux=null;shortcuts.delete(48);shortcuts.delete(16);return mask}
    if(shortcuts.has(48))mask|=48;
    if(shortcuts.has(16))mask|=16;
    // The worker can defer a submission during a network stall. Preserve the
    // intent of a quick tap only while that exact button edge is still pending.
    if(pulse||retryAux){
      const tokens=Ce.sample(0).tokens;
      if(pulse){
        const edge=tokens.find(([bit])=>bit&pulse);
        retryAux=edge?{code:pulse,bit:edge[0],stamp:edge[1]}:null;
      }else if(!tokens.some(([bit,stamp])=>bit===retryAux.bit&&stamp===retryAux.stamp))retryAux=null;
    }
    const key=shortcuts.has(72)?72:shortcuts.has(69)?69:shortcuts.has(70)?70:0;
    const a=key||controller?.aux||pulse||retryAux?.code;
    if(a)return (mask&~15)|a;
    // A plain Spin stays Spin with Down or diagonal movement, independent
    // of whether the direction came from touch, keyboard or controller.
    return mask&64&&!active.latest.meta.state.kart?mask&~12:mask;
  }
  function describe(mask,index) {
    if(!active||index!==0)return hi(mask,ee);
    if(controller?.waiting)return 'Release buttons and center the stick';
    if(mask===80&&onMap())return 'Suit locker';
    const action=controller?.aux;
    const labels=active.latest?.meta?.state?.kart?['Left','Right','Rear view','Brake','Gas','Drift','Item','Start']:['Left','Right','Up','Down','Jump','Run / action','Spin / dismount','Start'];
    const held=labels.filter((_,i)=>mask&(1<<i)&&!(action&(1<<i)));
    if(action)held.unshift(action===69?'Peek left':action===70?'Peek right':'Reserve');
    return held.join(' + ')||'No buttons pressed';
  }
  // Local worker hints are separate from all network input packets.
  // The first seat frame always carries a native fallback. If HD fails, an
  // already queued HD-only frame can be ignored. The next tick draws normally.
  const display=()=>active?.art&&!active.failed&&active.latest?.meta.seat!=null?{bwHD:true}:{};
  function drawHD(meta,w,h) {
    if(!active?.art||active.failed)return;
    if(w!==512||h!==288||meta.pin!==pin.game||meta.seat!==active.latest.meta.seat||
       !meta.state||meta.state.solo!==0||!Number.isInteger(meta.state.m)){
      fallback(active,Error('Unexpected HD frame'));
      return;
    }
    render(meta,null,w,h);
  }
  return {phoneSample:phone.sample,render,display,drawHD,clear,sync,stopped,status,toggle,assign,pad,chord,describe,pinned,loaded,autoPreview};
}
const bellwakeHD=createBellwake({"game":"f593fd6d42b014bbb8addd84936c074e4dca64ddc8e8ffadfc9a6eed757fa935","adapterSri":"sha256-9ZP9bUKwFLu4rd2Ek2wHTk3KZN3I6P+t/Jpu7XV/qTU=","adapter":"./bellwake.abjs?v=f593fd6d42b014bbb8ad","src":"./bellwake-art.mjs?v=4991f2447a17f22eb136","integrity":"sha256-SZHyRHoX8i6xNvRGWzB4VEsPuiVEL9YFCHWqWQqguII="});
var Rn=h("canvas").getContext("2d",{alpha:!1}),Tn=Rn.createImageData(256,240),rr=256,nr=240,yt=h("monitor"),V=null,ve=!0,gt=0,He=new Set,or=0,Dn=0,sr=0,Mn=0;function Be(){return["NES","SNES","GENESIS"].includes(ee)}function os(){return!!ee?Be()?ve?V?.state==="running"?"GAME READY \u2022 SOUND ON":"GAME READY \u2022 TAP SOUND":"GAME READY \u2022 MUTED":"GAME READY \u2022 SOUND COMING SOON":"CHOOSE A GAME"}function Me(){if(bellwakeHD.status())return;let t=h("soundToggle");t.disabled=!Be(),t.setAttribute("aria-pressed",String(ve)),t.textContent=Be()?ve?V?.state==="running"?"\u{1F50A} Sound on":"\u{1F50A} Enable sound":"\u{1F507} Muted":"Sound unavailable",h("rasterLabel").textContent=os()}function On(){for(let t of He)try{t.stop()}catch{}He.clear(),gt=0,or=0,Dn=sr=Mn=0}function ar(){if(!(!Be()||!ve))try{let t=window.AudioContext||window.webkitAudioContext;if(!t)return;(!V||V.state==="closed")&&(V=new t),V.state!=="running"&&V.resume().then(Me).catch(Me),Me()}catch{Me()}}function ss(t){if(!(t.audio instanceof ArrayBuffer)||!Be()||!Number.isInteger(t.audioRate)||t.audioRate<8e3||t.audioRate>96e3||!Number.isInteger(t.audioEnd)||!Number.isInteger(t.audioStart)||t.audioStart>t.audioEnd||t.audioEnd>t.stats[1]||t.audio.byteLength%8||t.audio.byteLength>524288||t.audioEnd<=or||(or=t.audioEnd,!ve||!V||V.state!=="running"||document.hidden))return;let e=new Float32Array(t.audio),r=e.length/2;if(!r)return;if(gt>V.currentTime+.35){for(let c of He)try{c.stop()}catch{}He.clear(),gt=0}let n=V.createBuffer(2,r,t.audioRate),i=n.getChannelData(0),s=n.getChannelData(1);for(let c=0;c<r;c++){let l=Number.isFinite(e[2*c])?Math.max(-1,Math.min(1,e[2*c])):0,f=Number.isFinite(e[2*c+1])?Math.max(-1,Math.min(1,e[2*c+1])):0;i[c]=l*.65,s[c]=f*.65,sr=Math.max(sr,Math.abs(l),Math.abs(f))}let a=V.createBufferSource();a.buffer=n,a.connect(V.destination),a.onended=()=>{He.delete(a);try{a.disconnect()}catch{}},He.add(a);let o=Math.max(gt,V.currentTime+.035);a.start(o),gt=o+n.duration,Dn+=r,Mn++}h("soundToggle").onclick=()=>{if(bellwakeHD.toggle())return;if(Be()){if(V?.state!=="running"&&ve){ar();return}ve=!ve,ve?ar():On(),Me(),N&&h("canvas").focus({preventScroll:!0})}};document.addEventListener("visibilitychange",()=>{document.hidden&&On()});var dr=!1;function Tt(){let t=!!(document.fullscreenElement||document.webkitFullscreenElement)||dr;h("fullscreen").setAttribute("aria-pressed",String(t)),h("fullscreen").textContent=t?"\u2715 Exit full screen":"\u26F6 Full screen";let e=document.body.classList.contains("theater");h("theater").setAttribute("aria-pressed",String(e)),h("theater").textContent=e?"Normal screen":"Large screen"}function Pn(t){dr=t,yt.classList.toggle("fullscreen-fallback",t),document.body.classList.toggle("display-fallback",t),Tt()}h("theater").onclick=()=>{document.body.classList.toggle("theater"),Tt(),yt.scrollIntoView({block:"start"}),N&&h("canvas").focus({preventScroll:!0})};h("fullscreen").onclick=async()=>{if(dr)Pn(!1);else if(document.fullscreenElement||document.webkitFullscreenElement)try{await(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)}catch{}else try{let t=yt.requestFullscreen||yt.webkitRequestFullscreen;if(!t)throw Error("Fullscreen API unavailable");await t.call(yt)}catch{Pn(!0)}Tt(),N&&h("canvas").focus({preventScroll:!0})};document.addEventListener("fullscreenchange",Tt);document.addEventListener("webkitfullscreenchange",Tt);window.addEventListener("keydown",t=>{t.key==="Escape"&&dr&&(Pn(!1),N&&h("canvas").focus({preventScroll:!0}))});function g(t,e=!1){h("status").textContent=t,h("status").style.color=e?"#ffbc91":"";let r=h("inviteStatus");r&&(r.textContent=t,r.dataset.warning=String(e))}function We(){return!!Y||!!S?.local}function R(){let t=oe&&!!w&&!M&&!!T&&!T.closed,e=!!te||!!b||!!Y||B||M||!!A,r=e||We(),n=!!te||!!b||!!Y||B||!!A;for(let i of document.querySelectorAll(".console-choice"))i.dataset.supported==="yes"&&(i.disabled=n);h("bellwakeLoad").disabled=M||n||bellwakeHD.pinned(),h("localPlay").disabled=!t||r||bellwakeHD.pinned(),h("localStop").hidden=!We(),h("localRestart").hidden=!S?.local,h("host").disabled=!t||e,h("join").disabled=e||!h("code").value.trim(),h("quickHost").disabled=!t||e,h("quickJoin").disabled=e||!h("quickCode").value.trim(),h("quickCode").disabled=e,h("joinGuide").textContent=bellwakeHD.pinned()?"Share the room code privately. Each player uses a separate device.":t?We()?"Create or join a room to switch local play to a fresh online match. Your current local game will restart.":"Your game is prepared. Choose Play Locally, Create Room or Join Room.":"Load the same game on both devices before you join.",h("previewOnly").disabled=M||r,h("rom").disabled=M||n,h("mode").disabled=!0,h("fixture").disabled=M||n;for(let i of document.querySelectorAll(".rom-option"))i.disabled=M||n;h("ready").disabled=!S||!!S.local||Q?.readyState!=="open"||Z?.readyState!=="open"||ze||N,h("leave").disabled=!(te||b||B||A),h("code").disabled=e,h("connectAnswer").disabled=B||_e!==0||!b||!!C?.remoteDescription||!h("answerCode").value.trim(),h("answerCode").disabled=_e!==0||!b||!!C?.remoteDescription}function Ue(t){jn();let e=b?.id||S?.id||Y,r=T;++O,N=!1,ye=!1,On(),bellwakeHD.stopped(),document.body.classList.remove("playing"),Nn(),Oe.clear(),Ce.clear(),Le.clear(),clearInterval(ir),ir=null,Q&&(Q.onclose=null,Q.onmessage=null,Q.close()),Z&&(Z.onclose=null,Z.onmessage=null,Z.close()),C&&(C.onconnectionstatechange=null,C.close()),S=null,Y=null,C=null,Q=null,Z=null,b=null,_e=null,te=null,B=!1,ze=!1,Xe=!1,St=!1,kt=0,Et=0,he=null,bt=null;let n=e&&r&&!r.closed?r.close(e).catch(()=>{}):Promise.resolve();return h("inviteBox").hidden=!0,h("answerBox").hidden=!0,h("invite").value="",h("answerCode").value="",h("connection").textContent=oe?"GAME READY":"OFFLINE",h("seatLabel").textContent="PLAYER \u2014",R(),t&&g(t),n}function z(t){let e=t instanceof Error?t.message:String(t);Ue("Session ended: "+e),hr++}async function Oi(){if(T&&!T.closed)return T;let t;t=new Xt({onFatal:e=>{T===t&&(T=null,oe=!1,w=null,An(),M=!1,h("rom").value="",h("romInfo").textContent="Emulator worker stopped. Reselect the local game.",z(e))}}),T=t;try{if((await t.ready())?.thread!=="dedicated-worker")throw Error("Invalid emulator worker startup");return t}catch(e){throw t.terminate(e,!1),T===t&&(T=null),e}}window.addEventListener("pagehide",()=>{T&&(T.terminate(Error("Page closed"),!1),T=null,oe=!1,w=null)});var Ln=new Map([["ArrowLeft",1],["ArrowRight",2],["ArrowUp",4],["ArrowDown",8],["KeyX",16],["KeyZ",32],["ShiftLeft",64],["ShiftRight",64],["Enter",128]]),Bn=new Map([["KeyA",1],["KeyD",2],["KeyW",4],["KeyS",8],["KeyF",16],["KeyG",32],["KeyR",64],["KeyT",128]]),Li=new Map([...Ln,["ShiftLeft",1024],["ShiftRight",1024],["Enter",2048],["KeyC",64],["KeyV",128],["KeyQ",256],["KeyE",512]]),as=new Map([...Ln,["ShiftLeft",1024],["ShiftRight",1024],["Enter",2048],["KeyC",64],["KeyV",128],["KeyQ",256],["KeyE",512]]),cs=new Map([...Bn,["KeyR",1024],["KeyT",2048],["KeyH",64],["KeyJ",128],["KeyU",256],["KeyI",512]]),Bi=new Map([...Bn,["KeyR",1024],["KeyT",2048],["KeyH",64],["KeyJ",128],["KeyU",256],["KeyI",512]]),ls=new Map([...Li,["Digit1",4096],["Digit2",8192]]),fs=new Map([...Bi,["KeyY",4096],["KeyO",8192]]);function us(){return ee==="PS1"?ls:ee==="GENESIS"?as:ee==="SNES"?Li:Ln}function hs(){return ee==="PS1"?fs:ee==="GENESIS"?cs:ee==="SNES"?Bi:Bn}function Ni(t){ee=t,ue=Wt[t]?.coreId??null;let e=t==="SNES",r=t==="GENESIS",n=t==="PS1";for(let i of document.querySelectorAll(".touchpad .actionpad button:not([data-control])"))!i.hasAttribute("data-ps1-only")&&!i.hasAttribute("data-genesis-only")&&!i.hasAttribute("data-snes-only")&&(i.textContent=Number(i.dataset.mask)===16?n?"\u25CB":"A":n?"\xD7":"B");document.body.classList.toggle("snes",e);for(let i of document.querySelectorAll("[data-snes-only]"))i.hidden=!e;for(let i of document.querySelectorAll("[data-ps1-only]"))i.hidden=!n;for(let i of document.querySelectorAll("[data-genesis-only]"))i.hidden=!r;for(let i of document.querySelectorAll("[data-control]"))i.dataset.mask=String(i.dataset.control==="select"?e||r||n?1024:64:e||r||n?2048:128),i.dataset.control==="select"&&(i.textContent=r?"MODE":"SELECT");(e||r||n||t==="CREATOR")&&(h("mode").value="0"),h("mode").options[0].textContent=e||r?"Repeat last \xB7 console standard":t==="CREATOR"?"Repeat last \xB7 Creator SDK":"Repeat last \xB7 tested NES default",h("modeHint").textContent=e||r?"Default prediction for this console.":t==="CREATOR"?"Creator games use the verified repeat-last baseline.":"Repeat last had the fewest rollbacks in four matched NES test traces; no universal performance claim.",h("coreLabel").textContent=t==="CREATOR"?"BROWSER GAME":t==="GENESIS"?"SEGA GENESIS":t==="PS1"?"PLAYSTATION TEST":t||"NES / SNES / WEB",Me()}function An(){bellwakeHD.clear();Ni(null)}var Oe=new Set;function Ri(t){let e=0;for(let r of Oe)e|=t.get(r)||0;return e}function wn(t){return(t&3)===3&&(t&=-4),(t&12)===12&&(t&=-13),t}for(let t of["keydown","keyup"])window.addEventListener(t,e=>{let r=us(),n=hs();!r.has(e.code)&&!(S?.local&&n.has(e.code))||!N||["INPUT","SELECT","BUTTON","TEXTAREA"].includes(e.target?.tagName)||(e.preventDefault(),t==="keydown"?(Oe.has(e.code)||(r.has(e.code)?Ce.press(r.get(e.code)):S?.local&&n.has(e.code)&&Le.press(n.get(e.code))),Oe.add(e.code)):Oe.delete(e.code),kt=Ri(r),Et=Ri(n))});window.addEventListener("blur",()=>{Oe.clear(),kt=0,Et=0,Re=[0,0],Ce.clear(),Le.clear()});document.addEventListener("visibilitychange",()=>{N&&(S?.local?(he=null,Oe.clear(),kt=Et=Ze=0,Ce.clear(),Le.clear(),g(document.hidden?"Local game paused while this tab is hidden.":"Playing locally \u2022 no room needed"),document.hidden||h("canvas").focus({preventScroll:!0})):document.hidden&&z("Keep both game windows visible."))});var be=[-2,-2],vt=[null,null],Re=[0,0],In="",Pi=["",""],ne=pi({changed:()=>{In="",Re=[0,0]},canLearn:()=>!N&&!We()&&!b&&!te&&!M});function zi(){return kt|Re[0]|Ze}function ds(){return Et|Re[1]}var Ne=new Map;function pr(){let t=0;for(let e of Ne.values())t|=e.bit;for(let e=1;e<=8192;e*=2)t&e&&!(Ze&e)&&Ce.press(e);Ze=t;for(let e of document.querySelectorAll(".touchpad button"))e.setAttribute("aria-pressed",String(!e.hidden&&!!(t&Number(e.dataset.mask))))}function Nn(){Ne.clear(),Ze=0;for(let t of document.querySelectorAll(".touchpad button"))t.setAttribute("aria-pressed","false")}var xt=document.querySelector(".touchpad .dpad");function Ui(t){let e=xt.getBoundingClientRect(),r=(t.clientX-e.left-e.width/2)/(e.width/2),n=(t.clientY-e.top-e.height/2)/(e.height/2);return(r<-.28?1:r>.28?2:0)|(n<-.28?4:n>.28?8:0)}xt.addEventListener("pointerdown",t=>{N&&(t.preventDefault(),xt.setPointerCapture(t.pointerId),Ne.set(t.pointerId,{bit:Ui(t),direction:!0}),pr())});xt.addEventListener("pointermove",t=>{Ne.get(t.pointerId)?.direction&&(Ne.set(t.pointerId,{bit:Ui(t),direction:!0}),pr())});for(let t of document.querySelectorAll(".touchpad .actionpad button"))t.addEventListener("pointerdown",e=>{!N||t.hidden||(e.preventDefault(),t.setPointerCapture(e.pointerId),Ne.set(e.pointerId,{bit:Number(t.dataset.mask)}),pr())});for(let t of[xt,...document.querySelectorAll(".touchpad .actionpad button")])for(let e of["pointerup","pointercancel","lostpointercapture"])t.addEventListener(e,r=>{Ne.delete(r.pointerId),pr()});window.addEventListener("blur",Nn);document.addEventListener("visibilitychange",()=>{document.hidden&&Nn()});function ji(){matchMedia("(any-pointer: coarse)").matches&&matchMedia("(max-width: 900px)").matches&&requestAnimationFrame(()=>h("monitor").scrollIntoView({block:"start",behavior:"instant"}))}function Ai(t){return(t.id||"Controller "+(t.index+1)).slice(0,100)}function Rt(){let t=li(navigator);ne.poll(t);let e=t.map(n=>n.index+":"+n.mapping+":"+n.id+":"+!!ne.getProfile(n)).join("|");if(e!==In){In=e;for(let n=0;n<2;n++){let i=be[n],s=h(n===0?"pad":"pad2"),a=[new Option("Auto-detect controller",String(-2)),new Option("Keyboard only",String(-1))];for(let o of t){let c=new Option(Ai(o)+(ne.getProfile(o)?" (learned)":o.mapping==="standard"?"":" (learn buttons below)"),String(o.index));ne.usable(o)||(c.disabled=!0),a.push(c)}i>=0&&!t.some(o=>o.index===i)&&a.push(new Option("Controller disconnected",String(i))),s.replaceChildren(...a),s.value=String(i)}}let r=bellwakeHD.assign(t);for(let n=0;n<2;n++){let i=t.find(c=>c.index===r[n]),s=bellwakeHD.pad(i,n),a=vt[n]===r[n]?Re[n]:0;if(N&&!document.hidden&&(n===0||S?.local)){let c=s&~a;for(let l=1;l<=8192;l<<=1)c&l&&(n===0?Ce:Le).press(l)}Re[n]=s;let o=i?Ai(i)+" \xB7 "+bellwakeHD.describe(s,n):be[n]===-1?"Keyboard selected":be[n]>=0?"Selected controller disconnected":t.some(c=>!ne.usable(c))&&!t.some(ne.usable)?"Controller detected. Open Connect or learn any controller below.":n===0?"No controller detected. Pair it in Bluetooth and press a button.":"Waiting for a second controller.";if(o!==Pi[n]){Pi[n]=o;let c=h(n===0?"padStatus":"pad2Status");c.textContent=o,c.dataset.connected=String(!!i)}}vt=r}function Fi(){Rt(),requestAnimationFrame(Fi)}for(let t=0;t<2;t++)h(t===0?"pad":"pad2").onchange=()=>{be[t]=Number(h(t===0?"pad":"pad2").value),be[t]>=0&&be[t]===be[1-t]&&(be[1-t]=-2,h(t===0?"pad2":"pad").value=String(-2)),vt[t]=null,Re[t]=0,Rt(),N&&h("canvas").focus({preventScroll:!0})};window.addEventListener("gamepadconnected",Rt);window.addEventListener("gamepaddisconnected",Rt);function ps(t,e){if(!t||typeof t.identity!="string"||!/^[a-f0-9]{64}$/.test(t.identity)||typeof t.romHash!="string")throw Error("Invalid local identity");if(!Wt[t.system]||t.coreId!==Wt[t.system].coreId||!pn(t.system,t.width,t.height))throw Error("Invalid local core metadata");oe=!0,w=t.identity,ns=e,Ni(t.system),h("mode").value="0",h("romInfo").textContent=t.system==="CREATOR"?"Your original game is ready to play. Multiplayer state capacity: "+(Number.isSafeInteger(t.stateBytes)?t.stateBytes/1024:"\u2014")+" KiB.":"Your game file is ready to play.",h("gameLabel").textContent=e,t.previewPixels&&($i(t.previewPixels,t.width,t.height,t.bellwake),h("frame").textContent="\u2014",h("confirmed").textContent="\u2014",h("rollbacks").textContent="\u2014",h("replays").textContent="\u2014"),h("connection").textContent=bellwakeHD.pinned()?"ONLINE READY":"LOCAL ROM READY",h("seatLabel").textContent="PREVIEW \xB7 NOT PLAYING",bellwakeHD.loaded()||g("Game ready. Preview loaded. Press Play locally, or use an online private room.")}async function ms(t,e,r=e){let n=await Oi(),i=await n.load(t,0,r);if(T!==n||n.closed)throw Error("Emulator worker unavailable");ps(i,e)}async function cr(t,e,r=e){if(ne.active()){g("Finish or cancel controller learning first.",!0);return}if(!(M||b||te||Y)){S?.local&&Ue(),M=!0,oe=!1,w=null,An(),R(),h("empty").hidden=!1,h("gameLabel").textContent="Loading local game\u2026",g("Loading local emulator preview\u2026");try{await ms(await t(),e,r)}catch(n){oe=!1,w=null,An(),h("rom").value="",g(n.message,!0),h("romInfo").textContent="No compatible game selected",h("empty").hidden=!1,h("gameLabel").textContent="No game loaded"}finally{M=!1,R()}}}window.addEventListener("arcadebridge:creator-game",t=>{let e=t.detail;if(!e||typeof e.json!="string"||typeof e.title!="string"||e.json.length>32768)return;if(te||b||Y||M){g("End the current game or room before selecting a creator game.",!0);return}h("previewOnly").checked=!!e.online;let r=new TextEncoder().encode(e.json);cr(()=>r.buffer,e.title.slice(0,72),e.title.slice(0,72)+".abgame"),h("monitor").scrollIntoView({block:"start"})});h("rom").addEventListener("change",async t=>{let e=t.target.files?.[0];if(e){t.target.value="";try{if(/\.(html|zip|abjs|abgame)$/i.test(e.name)){if(M||b||te||Y)return;g("Checking browser game\u2026");let r=await Ei(e);await cr(()=>r.bytes.buffer.slice(r.bytes.byteOffset,r.bytes.byteOffset+r.bytes.byteLength),r.title,r.filename)}else await cr(()=>{if(e.size>8389120)throw Error("This cartridge picker handles supported files up to 8 MiB. Use the separate N64 or GBA player for those systems; PlayStation retail discs are not supported yet.");return e.arrayBuffer()},e.name)}catch(r){g(r.message,!0),h("rom").value=""}}});h("fixture").onclick=()=>{};var gs={ps1:["Twin-Pads-PS1.psxexe","Twin Pads PlayStation \xB7 original controller test"],genesis:["Twin-Pads-Genesis.gen","Twin Pads Genesis \xB7 original two-player demo"],signal:["Signal-Rally.abjs","Signal Rally \xB7 original browser game"],race:["Twin-Torque-v1.1.nes","Twin Torque \xB7 original racing"],snes:["Twin-Pads-SNES.sfc","Twin Pads \xB7 free two-player practice"]};for(let t of document.querySelectorAll(".rom-option"))t.onclick=()=>{if(M||b||te||Y)return;let e=gs[t.dataset.rom];if(e)return h("rom").value="",cr(async()=>{let r=await fetch("./roms/"+e[0]);if(!r.ok)throw Error("Demo game unavailable");return r.arrayBuffer()},e[1],e[0])};h("code").oninput=R;h("answerCode").oninput=R;h("mode").onchange=()=>{};h("leave").onclick=()=>Ue("You left the game.");h("copyGameExport").onclick=async()=>{try{let t=await fetch("./AI-GAME-EXPORT.txt");if(!t.ok)throw Error("Instructions unavailable");await navigator.clipboard.writeText(await t.text()),g("AI export instructions copied. Paste them into your AI game creator.")}catch{g("Open the export instructions link to copy them.")}};h("copy").onclick=async()=>{try{await navigator.clipboard.writeText(h("invite").value),g("Connection code copied. Send it to your friend.")}catch{h("invite").select(),g("Select and copy the connection code.")}};function $i(t,e=rr,r=nr,bw){if(bw?.hdOnly===true&&t==null){bellwakeHD.drawHD(bw,e,r);return}if(t==null)return;if(!pn(ee,e,r)||!(t instanceof ArrayBuffer)||t.byteLength!==e*r*4)throw Error("Invalid worker frame");if(bellwakeHD.render(bw,t,e,r))return;(rr!==e||nr!==r||Rn.canvas.width!==e||Rn.canvas.height!==r)&&(rr=e,nr=r,h("canvas").width=e,h("canvas").height=r,Tn=Rn.createImageData(e,r)),Me();let n=new Uint32Array(t),i=Tn.data;for(let s=0;s<n.length;s++){let a=n[s];i[4*s]=a&255,i[4*s+1]=a>>>8&255,i[4*s+2]=a>>>16&255,i[4*s+3]=255}Rn.putImageData(Tn,0,0),h("empty").hidden=!0}function ys(t){h("frame").textContent=t[0],h("confirmed").textContent=t[1],h("rollbacks").textContent=t[4],h("replays").textContent=t[5]}function Pt(t){if(!Array.isArray(t?.stats)||t.stats.length!==12||t.stats.some(e=>!Number.isInteger(e)||e<0)||typeof t.digest!="string"||!/^[a-f0-9]{64}$/.test(t.digest))throw Error("Invalid worker metrics");S.stats=t.stats,S.digest=t.digest,ys(t.stats),$i(t.pixels,t.width,t.height,t.bellwake),ss(t)}async function vs(){if(!N||!S||!T||Q?.readyState!=="open")return;let t=performance.now();if(he!==null&&t-he>1e3){if(ye){T.terminate(Error("Simulation clock stalled in emulator worker"));return}return z("Simulation clock stalled.")}if(bt!==null&&t-bt>3500)return z("Peer input timed out.");if(ye)return;if(Q.bufferedAmount>32768)return z("Input channel backlog");let e=O,r=T,n=S.id,i=Q;ye=!0,he=t;try{let s=Ce.sample(bellwakeHD.phoneSample(zi())),a=await r.tick(n,wn(bellwakeHD.chord(s.mask,0)));if(e!==O||!S||S.id!==n||Q!==i||i.readyState!=="open")return;if(i.bufferedAmount>32768)throw Error("Input channel backlog");if(!(a.packet instanceof ArrayBuffer)||a.packet.byteLength<156||a.packet.byteLength>540)throw Error("Invalid worker packet");i.send(a.packet),a.submitted&&Ce.ack(s),Pt(a)}catch(s){e===O&&z(s)}finally{e===O&&(ye=!1)}}async function Gi(){if(bellwakeHD.pinned())return;if(ar(),ne.active()){g("Finish or cancel controller learning first.",!0);return}if(!oe||!w||!T||M||te||b||We())return;let t=T,e=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join(""),r=++O;Y=e,g("Starting local game\u2026"),R();try{let n=await t.localOpen(e,0,w);if(r!==O||T!==t||Y!==e)return;if(n.identity!==w||!n.local||n.peerDigest!==n.digest||n.peerFrame!==n.stats?.[1])throw Error("Local game state verification failed");Y=null,S={id:e,local:!0,stats:n.stats,digest:n.digest,peerDigest:n.peerDigest,peerFrame:n.peerFrame},_e=null,N=!0,he=null,hr=0,document.body.classList.add("playing"),ji(),h("connection").textContent="LOCAL PLAY",h("seatLabel").textContent="PLAYERS 1 & 2 \xB7 SAME DEVICE",Pt(n),g("Playing locally \u2022 no room needed"),R(),h("canvas").focus({preventScroll:!0}),ir=setInterval(Cs,1e3/(ee==="GENESIS"?59.923:60))}catch(n){r===O&&z(n)}}async function Cs(){if(!N||!S?.local||!T||document.hidden)return;let t=performance.now();if(he!==null&&t-he>1e3&&!ye&&(he=null),ye)return;let e=O,r=S.id,n=T;ye=!0,he=t;try{let i=Ce.sample(zi()),s=Le.sample(ds()),a=await n.localTick(r,wn(bellwakeHD.chord(i.mask,0)),Mi?0:wn(bellwakeHD.chord(s.mask,1)));if(e!==O||S?.id!==r)return;if(Ce.ack(i),Le.ack(s),!a.local||a.peerDigest!==a.digest||a.peerFrame!==a.stats?.[1])throw Error("Local peer state mismatch");Pt(a),S.peerDigest=a.peerDigest,S.peerFrame=a.peerFrame}catch(i){e===O&&z(i)}finally{e===O&&(ye=!1)}}h("localPlay").onclick=Gi;h("canvas").addEventListener("click",()=>{N&&h("canvas").focus({preventScroll:!0})});h("localStop").onclick=()=>Ue("Local play ended. Play locally again or create a room.");h("localRestart").onclick=()=>{S?.local&&(Ue("Restarting local game\u2026"),Gi())};function zn(t,e){let r=O;setTimeout(()=>{r===O&&b&&e()&&z(t)},250)}function wi(t){if(Q||t.label!=="ab-byog/1"||t.ordered||t.maxRetransmits!==0)return t.close(),z("Unexpected peer channel");Q=t,t.binaryType="arraybuffer",t.onopen=()=>{h("connection").textContent="P2P CONNECTED",g("Peer connected. Press ready on both screens."),qi(),R()},t.onclose=()=>{C&&zn("Input channel closed",()=>Q===t&&t.readyState==="closed")};let e=0,r=Date.now();t.onmessage=n=>{let i=O;try{if(!(n.data instanceof ArrayBuffer)||n.data.byteLength<156||n.data.byteLength>540||!T||!S)throw Error("Unexpected input packet");let s=Date.now();if(s-r>=1e3&&(r=s,e=0),++e>180)throw Error("Input rate limit");let a=S.id;T.receive(a,n.data).then(o=>{i!==O||!S||S.id!==a||(Pt(o),bt=performance.now())}).catch(o=>{i===O&&z(o)})}catch(s){i===O&&z(s)}}}async function lr(){C.iceGatheringState!=="complete"&&await new Promise((t,e)=>{let r=setTimeout(()=>{n(),C.localDescription?.sdp.includes("a=candidate:")?t():e(Error("No direct connection route found"))},1e4),n=()=>C?.removeEventListener("icegatheringstatechange",i),i=()=>{C.iceGatheringState==="complete"&&(clearTimeout(r),C.removeEventListener("icegatheringstatechange",i),t())};C.addEventListener("icegatheringstatechange",i),i()})}var Ss=24e3,Un=600*1e3,Ki="0123456789ABCDEFGHJKMNPQRSTVWXYZ";function bs(){return[...crypto.getRandomValues(new Uint8Array(12))].map(e=>Ki[e&31]).join("")}function Vi(t){return"AB-"+t.match(/.{4}/g).join("-")}function Yi(t){let e=t.trim().toUpperCase().replace(/^AB[- ]?/,"").replace(/[- ]/g,"");if(e.length!==12||[...e].some(r=>!Ki.includes(r)))throw Error("Enter the full room code your friend shared.");return e}var Ji=t=>"ab-arcadebridge-"+t.toLowerCase();function jn(){let t=A;if(t){A=null,t.closed=!0,clearTimeout(t.timer);try{t.conn?.close()}catch{}try{t.peer?.destroy()}catch{}h("quickInviteBox").hidden=!0}}function qi(){A&&Q?.readyState==="open"&&Z?.readyState==="open"&&(jn(),g("Friend connected. Both players can press Ready."))}function xe(t,e){A!==t||t.closed||(jn(),b||C?Ue("Could not establish a direct game connection. "+e):(B=!1,R(),g("Room connection failed: "+e,!0)))}function _t(t,e,r){clearTimeout(t.timer),t.timer=setTimeout(()=>xe(t,r),e)}function Hi(t){let e={host:"0.peerjs.com",port:443,secure:!0,path:"/",key:"peerjs",debug:0,config:{iceServers:[{urls:"stun:stun.l.google.com:19302"}]}};return t?new ut(t,e):new ut(e)}function Ii(t){let e=C.localDescription;if(!e?.sdp.includes("a=candidate:"))throw Error("No direct connection candidate found.");return Zi({v:1,kind:t,id:b.id,identity:w,core:ue,mode:0,created:Date.now(),sdp:e.sdp})}function tr(t,e){if(A!==t||!t.conn?.open)throw Error("Room connection closed.");t.conn.send(e)}function Wi(t,e){if(A!==t||t.conn||e.label!=="arcadebridge-room-v1"){e.close();return}t.conn=e,e.on("error",()=>{A===t&&t.conn===e&&xe(t,"Friend connection failed. Try again or use manual connection.")}),e.on("close",()=>{A===t&&!t.closed&&t.conn===e&&xe(t,"Friend left before game connection completed.")}),e.on("open",()=>{A===t&&(_t(t,35e3,"Game connection timed out. Your network may require a relay."),t.role==="guest"&&(g("Friend found. Checking matching game files\u2026"),tr(t,{op:"join",core:ue,identity:w,mode:0})))});let r=Promise.resolve();e.on("data",n=>{r=r.then(async()=>{if(!(A!==t||t.conn!==e)){if(!n||typeof n!="object"||Array.isArray(n)||JSON.stringify(n).length>26e3)throw Error("Invalid room message.");if(t.role==="host"&&n.op==="join"&&!t.started){if(Object.keys(n).length!==4||n.core!==ue||n.identity!==w||n.mode!==0){tr(t,{op:"reject"}),g("Friend has a different game file. The room remains available.",!0),t.conn=null,t.timer&&clearTimeout(t.timer),setTimeout(()=>e.close(),200),_t(t,Un,"Room expired. Create a fresh room.");return}if(t.started=!0,g("Matching game confirmed. Connecting\u2026"),await ur(Xi(),0),A!==t||(await C.setLocalDescription(await C.createOffer()),await lr(),A!==t))return;tr(t,{op:"offer",code:Ii("offer")});return}if(t.role==="guest"&&n.op==="reject"){xe(t,"Your friend selected a different game file or version.");return}if(t.role==="guest"&&n.op==="offer"&&!t.started&&typeof n.code=="string"){let i=fr(n.code,"offer");if(i.identity!==w||i.core!==ue)throw Error("Game mismatch.");if(t.started=!0,await ur(i.id,1),A!==t||(await C.setRemoteDescription({type:"offer",sdp:i.sdp}),await C.setLocalDescription(await C.createAnswer()),await lr(),A!==t))return;tr(t,{op:"answer",code:Ii("answer")});return}if(t.role==="host"&&n.op==="answer"&&t.started&&typeof n.code=="string"&&!C.remoteDescription){let i=fr(n.code,"answer");if(i.identity!==w||i.core!==ue||i.id!==b.id)throw Error("Mismatched room response.");await C.setRemoteDescription({type:"answer",sdp:i.sdp}),g("Connecting to your friend\u2026");return}throw Error("Unexpected room message.")}}).catch(i=>xe(t,i.message))})}h("quickCode").oninput=R;h("quickHost").onclick=async()=>{try{if(ne.active())throw Error("Finish or cancel controller learning first.");if(!oe||!w||M||b||te||Y)throw Error("Choose a game first.");B=!0,R(),await mr();let t=bs(),e={role:"host",code:t,peer:null,conn:null,started:!1,closed:!1,timer:null};A=e,B=!1,R(),g("Creating your room\u2026");let r=Hi(Ji(t));e.peer=r,_t(e,15e3,"Room service unavailable. Try again or use manual connection."),r.on("open",()=>{A===e&&(h("roomInvite").value=Vi(t),h("quickInviteBox").hidden=!1,g("Room ready. Share the short room code or link with your friend."),_t(e,Un,"Room expired. Create a fresh room."),R())}),r.on("connection",n=>Wi(e,n)),r.on("error",()=>xe(e,"Room service unavailable. Try again or use manual connection."))}catch(t){A?xe(A,t.message):g(t.message,!0)}finally{B=!1,R()}};h("quickJoin").onclick=async()=>{try{let t=Yi(h("quickCode").value);if(!oe||!w)throw Error("Choose the same game as your friend first. Your room code will stay here.");if(ne.active()||M||b||te||Y)throw Error("Finish loading or leave the current room first.");B=!0,R(),await mr();let e={role:"guest",code:t,peer:null,conn:null,started:!1,closed:!1,timer:null};A=e,B=!1,R(),g("Finding your friend\u2019s room\u2026");let r=Hi();e.peer=r,_t(e,2e4,"Room not found or direct network connection unavailable."),r.on("open",()=>{A===e&&Wi(e,r.connect(Ji(t),{label:"arcadebridge-room-v1",serialization:"json",reliable:!0}))}),r.on("error",()=>xe(e,"Room not found or room service unavailable. Check the code and ask the host to keep the room open."))}catch(t){A?xe(A,t.message):g(t.message,!0)}finally{B=!1,R()}};h("copyRoom").onclick=async()=>{try{let t=h("roomInvite").value;await navigator.clipboard.writeText(t),g("Room code copied. Send it privately to your friend.")}catch{h("roomInvite").select(),g("Select and copy your room code.")}};h("copyRoomLink").onclick=async()=>{try{let t=h("roomInvite").value,e=new URL(location.href);e.hash="room="+encodeURIComponent(t),await navigator.clipboard.writeText(e.toString()),g("Invitation link copied. Send it privately to your friend.")}catch{g("Copy the room code instead.")}};var Xi=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),t=>t.toString(16).padStart(2,"0")).join("");function Zi(t){return"AB1."+btoa(JSON.stringify(t)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function fr(t,e){let r=t.trim();if(r.length>Ss||!/^AB1\.[A-Za-z0-9_-]+$/.test(r))throw Error("Paste the complete ArcadeBridge connection code.");let n;try{n=JSON.parse(atob(r.slice(4).replace(/-/g,"+").replace(/_/g,"/")))}catch{throw Error("Invalid connection code")}if(!n||Object.keys(n).length!==8||n.v!==1||n.kind!==e||!/^[a-f0-9]{32}$/.test(n.id)||!/^[a-f0-9]{64}$/.test(n.identity)||!["jsnes-nes-mapper0-ntsc","lakesnes-snes-ntsc-v1","mdcore-genesis-ntsc-v1","mohrt-ps1-diagnostic-ntsc-v1","arcadebridge-creator-v1"].includes(n.core)||n.mode!==0||!Number.isFinite(n.created)||Math.abs(Date.now()-n.created)>Un||typeof n.sdp!="string"||n.sdp.length>15e3)throw Error("Invalid or expired connection code.");let i=n.sdp.split(/\r?\n/).filter(s=>s.startsWith("m="));if(!n.sdp.startsWith(`v=0\r
`)||i.length!==1||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(i[0])||!n.sdp.includes("a=fingerprint:sha-256 ")||!n.sdp.includes("a=candidate:"))throw Error("Only encrypted game connections are supported.");return n}function Qi(t){let e=C.localDescription;if(!e?.sdp.includes("a=candidate:"))throw Error("No direct connection candidate found.");h("invite").value=Zi({v:1,kind:t,id:b.id,identity:w,core:ue,mode:0,created:Date.now(),sdp:e.sdp}),h("inviteBox").hidden=!1,h("inviteLabel").textContent=t==="offer"?"1. Send this invite code to your friend":"2. Send this response code back to the host",h("answerBox").hidden=t!=="offer",g(t==="offer"?"Invite ready. Send the full code to a friend and ask for their response.":"Response ready. Send it back to your friend.")}function eo(){if(St||!ze||!Xe||Q?.readyState!=="open")return;St=!0;let t=b.id;g("Both players ready. Starting\u2026"),setTimeout(()=>{b?.id===t&&(N=!0,he=null,bt=null,document.body.classList.add("playing"),ji(),h("canvas").focus({preventScroll:!0}),g("Playing with your friend \u2022 direct encrypted connection"),R(),ir=setInterval(vs,1e3/(ee==="GENESIS"?59.923:60)))},300)}function to(){_e===0&&ze&&Xe&&!St&&Z?.readyState==="open"&&(Z.send(JSON.stringify({op:"start",id:b.id})),eo())}function Di(t){if(Z||t.label!=="ab-control/1"||!t.ordered||t.maxRetransmits!==null)return t.close(),z("Unexpected connection control");Z=t,t.onopen=()=>{qi(),R()},t.onclose=()=>{b&&zn("Friend disconnected",()=>Z===t&&t.readyState==="closed")},t.onmessage=e=>{try{if(typeof e.data!="string"||e.data.length>256)throw Error("Invalid control message");let r=JSON.parse(e.data);if(!r||Object.keys(r).length!==2||r.id!==b?.id)throw Error("Invalid connection control");if(r.op==="ready")Xe=!0,to();else if(r.op==="start"&&_e===1&&ze&&Xe)eo();else throw Error("Unexpected control message")}catch(r){z(r)}}}async function ur(t,e){if(!oe||!T||!w||We()||b||M)throw Error("Choose a matching game and exit local play before connecting.");let r=++O;b={id:t,core:ue,identity:w,mode:0},_e=e,te=t,ze=Xe=St=!1,hr=0,R(),h("seatLabel").textContent="PLAYER "+(e+1);let n=await T.open(t,e,0,w);if(r!==O||b?.id!==t)throw Error("Connection canceled");if(n.identity!==w||n.seat!==e)throw Error("Game identity mismatch");S={id:t,stats:n.stats,digest:n.digest},Pt(n),C=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}],iceCandidatePoolSize:0});let i=C;i.onconnectionstatechange=()=>{C===i&&["failed","disconnected","closed"].includes(i.connectionState)&&zn("Direct connection interrupted. Some networks require a relay, coming later.",()=>C===i&&["failed","disconnected","closed"].includes(i.connectionState))},i.ontrack=()=>z("Unexpected media stream"),i.ondatachannel=s=>{s.channel.label==="ab-control/1"?Di(s.channel):wi(s.channel)},e===0&&(wi(i.createDataChannel("ab-byog/1",{ordered:!1,maxRetransmits:0})),Di(i.createDataChannel("ab-control/1",{ordered:!0})))}async function mr(){if(S?.local){let t=Ue("Switching to a fresh online match\u2026");B=!0,R(),await t}h("previewOnly").checked=!0}h("host").onclick=async()=>{try{if(ne.active())throw Error("Finish or cancel controller learning first.");if(!oe||!w||M||b||te||Y)throw Error("Choose a game first.");B=!0,R(),await mr(),g("Creating direct invite\u2026"),await ur(Xi(),0),await C.setLocalDescription(await C.createOffer()),await lr(),Qi("offer")}catch(t){b?z(t):g(t.message,!0)}finally{B=!1,R()}};h("join").onclick=async()=>{try{if(ne.active())throw Error("Finish or cancel controller learning first.");let t=fr(h("code").value,"offer");if(!oe||!w)throw h("previewOnly").checked=!0,Error("Choose the same game file as your friend, then click Join Friend again. Your invitation is saved in the box.");if(t.identity!==w||t.core!==ue)throw h("previewOnly").checked=!0,Error("Game mismatch. Choose the exact same game file and version as your friend. Your invitation is saved.");if(M||b||te||Y)throw Error("Finish loading or leave the active online match first.");B=!0,R(),await mr(),g("Connecting to your friend\u2026"),await ur(t.id,1),await C.setRemoteDescription({type:"offer",sdp:t.sdp}),await C.setLocalDescription(await C.createAnswer()),await lr(),Qi("answer")}catch(t){b?z(t):g(t.message,!0)}finally{B=!1,R()}};h("connectAnswer").onclick=async()=>{try{let t=fr(h("answerCode").value,"answer");if(!b||_e!==0||t.id!==b.id||t.identity!==w||t.core!==ue)throw Error("Response does not match this invitation.");B=!0,R(),await C.setRemoteDescription({type:"answer",sdp:t.sdp}),g("Connecting directly. Wait for both players to be connected.")}catch(t){g(t.message,!0)}finally{B=!1,R()}};h("ready").onclick=()=>{ar();try{if(!Z||Z.readyState!=="open")throw Error("Connection not ready");ze=!0,Z.send(JSON.stringify({op:"ready",id:b.id})),g("Ready. Waiting for your friend."),to(),R()}catch(t){z(t)}};
// A link can be opened in an existing tab. Only stage the room code. Joining
// and choosing Ready still require the player's explicit actions.
function receiveRoomLink(){
  if(!location.hash.startsWith('#room='))return false;
  const field=h('quickCode');
  try{
    field.value=Vi(Yi(decodeURIComponent(location.hash.slice(6))));
  }catch{
    field.value='';
    g('Invalid room link.',true);
    return true;
  }
  if(bellwakeHD.pinned()){
    g('Crownstomp is ready. Choose Join Room to accept the invitation.');
    h('quickJoin').scrollIntoView({block:'center'});
  }else{
    g('Room invitation received. Load Crownstomp, then choose Join Room.');
    h('gamePlayer').scrollIntoView({block:'start'});
  }
  return true;
}
async function xs(){
  try{await Oi()}catch{g('Game runtime unavailable.',true);return}
  if(!receiveRoomLink()&&!oe&&!M)g('Load Crownstomp on both devices to create or join a room.');
  Rt();
  requestAnimationFrame(Fi);
  R();
}
Object.defineProperty(window,"arcadeDiagnostics",{value:()=>{let t=S?.stats;return{shadowCursor:En?.cursor,shadowSource:En?.source,shadowWire:En?.wire,lastHandoff:Qo,soloHosted:Mi,queued:es,waitCount:ts,halted:rs,running:N,seat:_e,status:h("status").textContent,frame:t?.[0],stable:t?.[1],ack:t?.[2],rollbacks:t?.[4],replayed:t?.[5],peerVerified:t?.[9],digest:S?.digest,local:!!S?.local,localPeerDigest:S?.peerDigest,localPeerFrame:S?.peerFrame,system:ee,coreId:ue,width:rr,height:nr,controllerAssignments:[...vt],controllerMasks:[...Re],touchMask:Ze,sound:{supported:Be(),enabled:ve,context:V?.state,playedSamples:Dn,batches:Mn,peak:sr,lastFrame:or},frameErrors:hr,workerActive:!!T&&!T.closed,workerPending:T?.pending.size??0,tickInFlight:ye}}});Object.defineProperty(window,"arcadeNetwork",{value:async()=>{if(!C)return null;let t=await C.getStats(),e=[...t.values()].find(n=>n.type==="transport")?.selectedCandidatePairId,r=t.get(e);return{local:t.get(r?.localCandidateId)?.candidateType,remote:t.get(r?.remoteCandidateId)?.candidateType,state:r?.state}}});
// Select only after the worker is ready and the invitation fields are populated.
xs().then(bellwakeHD.autoPreview);
