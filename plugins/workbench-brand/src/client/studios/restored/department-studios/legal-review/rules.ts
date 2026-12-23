import { channels, reminders, products } from './model.ts'
import { groupNames, lexicon } from './lexicon.ts'
export type Rule = [string,string,RegExp|null,boolean,string,string,(string|null)?]
export type Issue = {start:number;end:number;sentence:string;hits:Rule[];caution:boolean;suggestion:string;high:boolean}
const law='https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/tssps/art/2023/art_5b42f4a552f644ffa556ab431f68b262.html'
const reg='https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/fgs/art/2023/art_4ca076ac0eeb4a9e9204e0cee26e359b.html'
export function findIssues(text:string,original:string,active:number,product:string[]|null,id:string,healthOn:boolean,enabled:Record<string,boolean>){
 const ordinary=id==='普通食品',supp=id==='保健食品'
 const rules:Rule[]=[
 ['大健康','疾病或治疗效果',/治愈|根治|治疗|预防疾病|治失眠|替代药物|停药|抗癌|包治|逆转糖尿病|药到病除|代替吃药|治疗失眠|治好|消炎止痛/,true,'检查是否在暗示产品能防治疾病。食品推广应移除这类承诺，其他健康产品需转专业审核。','如属科普、引用或否定句，请人工判断。'],
 ['大健康',ordinary?'普通食品涉及保健功能':supp?'核对批准的保健功能':'核对产品身份和功效依据',/(?:增强|提高|提升|调节|改善|加强)(?:人体|身体|自身)?免疫力|改善睡眠|促进睡眠|助眠|降(?:低)?(?:血糖|血压|血脂|三高)|调节血糖|祛湿|养胃|排毒|瘦身|减肥|保护肝脏|缓解疲劳|补气血|降压|控糖/,ordinary,ordinary?'普通食品不可宣称保健功能。换成“有助于”也不能解决，请删除功效承诺，改用可核实的产品事实。':supp?'对照注册或备案凭证及说明书，确认获批功能、适用人群和广告审批内容，不能推断成品功效。':'需结合产品身份、传播目的和证据判断。不要把原料研究或个人体验直接写成产品效果。',ordinary?'《食品安全法实施条例》第三十八条':supp?'保健食品广告审查相关规定第七条':'产品类别和证据待核实',ordinary?law:supp?reg:null],
 ['大健康','效果或安全保证',/无副作用|没有副作用|\d+天见效|[一二三四五六七八九十]+天见效|立刻见效|百分百有效|100%有效|人人适用|老少皆宜|绝对安全|吃了就瘦/,true,'时间、效果和安全性保证需要重点审核，不建议向所有消费者作统一承诺。','内部风险提示 · 请核对原始依据及适用人群。'],
 ['大健康','专业背书或研究外推',/医生推荐|专家推荐|院士推荐|临床证实|医学证明|研究表明|实验表明|医师推荐/,false,'核对推荐主体、研究对象、剂量和适用人群，确认该类广告是否允许使用此类背书。','内部证据核验提示'],
 ['通用广告','价格或排名依据不足',/全网最低价?|全网最便宜|全网第一|销量冠军|行业第一|全国第一|史上最低|最低价|第一品牌|世界第一/,false,'请核对比较范围、时间、规格和证据。没有可靠依据时去掉比较。','内部预审提示 · 需单独核对价格和排名材料。'],
 ['通用广告','绝对化或结果保证',/保证学会|包教包会|保证赚钱|稳赚|零风险|绝对有效|保证有效|最高级|国家级|顶级|最好的?|最佳|100%成功|百分百成功|保证通过|百分之百有效/,false,'核对这句话的对象与语境。描述商品优势或保证结果时优先改写，正式名称与客观事实需人工判断。','内部预审提示 · 不能只凭单个词认定违规。'],
 ['平台','可能引导站外交易',/加(?:我|我的)?(?:微信|微|好友|v信|V信)|微信号|私信.{0,8}(?:下单|付款|链接|微信)|扫码.{0,6}(?:加|下单|进群)|直接转账|线下交易|私下转账|加群下单|主页.{0,6}联系/,false,channels[active]+'场景下请核对联系方式及交易路径。'+reminders[active],'平台现行规则待核实，不按命中词直接判违规。'],
 ['平台','互动或引导条件',/点赞.{0,6}(?:送|抽奖|领取)|关注.{0,6}(?:送|领取|领奖)|转发.{0,6}(?:送|领奖|抽奖)/,false,'检查互动是否与利益交换绑定，并核对活动规则和适用条件。','平台活动规则待核实。']]
 rules.push(
 ['大健康','原料研究与成品效果',/原料研究|原料.{0,10}(研究|实验|功效)|含有.{0,16}(所以|因此|就能)|动物实验|细胞实验|体外实验|药典|本草纲目|药食同源.{0,8}(效果|有效|疗效|功能)/,false,'先核对研究对象、配方、剂量与人群。不能把原料研究或传统用途直接写成成品功效。','内部核对项 · 需查原始文献和产品材料。'],
 ['大健康','体验与前后对比',/亲测有效|患者自述|用户反馈|喝前喝后|吃前吃后|服用前后|前后对比|见证效果|瘦了.{0,4}[斤公斤]|好评率.{0,5}%/,false,'核实体验来源和授权，个人体验不能证明其他人会获得同样效果。','内部核对项 · 对比图和真实经历尚未核验。'],
 ['大健康','研究数据或样本',/有效率|临床试验|人体试验|\d+(?:\.\d+)?[%％].{0,8}(用户|患者|受试者|有效|改善)/,false,'核对研究来源、样本、指标与结论是否适用于这款产品。','内部证据核验提示'])
 const types=['疾病及身体作用','保健功能表述','中医功效与体质','绝对化或商品属性','原料身份与名称','适用人群与背书','数据及引用','营销引导']
 const guidance=['请核对是否暗示治疗、预防或特定身体作用，不能仅凭一个词判断。','核对产品身份与宣称范围，区分营养信息和保健功能。','核对上下文，不要把传统功效推导为成品效果。','核对标签、检测或认证依据，不以词表命中直接认定违规。','核对原料来源、品种、部位、使用范围和产品类别。','检查适用人群和推荐者资质，核对是否允许这类推荐。','核对数据来源、使用范围与授权，不把研究结论扩大到成品。','请依实际发布平台核对互动、促销和导流条件。']
 const found:Issue[]=[]
 for(const m of text.matchAll(/[^。！？!?；;\n]+[。！？!?；;]*/g)){
 const sentence=m[0].trim();if(!sentence)continue
 const start=m.index+m[0].indexOf(sentence)
 const hits=rules.filter(r=>enabled[r[0]]&&r[2]?.test(sentence))
 for(let n=0;n<lexicon.length;n++){
 const k=n===7?'平台':(n===3||n===6&&!healthOn)?'通用广告':'大健康'
 if(n===7&&sentence.match(lexicon[n])?.[0]==='全网最低价')continue
 if(!enabled[k]||hits.some(r=>r[0]===k))continue
 const match=sentence.match(lexicon[n])
 if(match)hits.push([k,types[n],null,false,guidance[n],'本地风险词库 v0.2 · '+groupNames[n]+' · '+match[0]+'。仅作线索。'])
 }
 if(!hits.length)continue
 const caution=/不得|不能宣称|不可宣称|不能替代|并非|不建议|禁止|并不能|不具备|没有证据|不代表/.test(sentence)
 const suggested:Record<string,string>={'每天一杯，帮你增强免疫力。':'这是我下午常喝的一款茶。','今天全网最低价。':'购买前请先核对实际价格。','加我微信，直接转账下单更便宜。':'','加我微信，直接转账报名。':'','零基础也保证学会！':'课程从基础练习开始。'}
 const demo=product===products[0]||product===products[2]
 let suggestion=sentence==='今天全网最低价。'?suggested[sentence]:demo&&original.includes('这节课从找光线开始')&&sentence==='零基础也保证学会！'?suggested[sentence]:demo&&original.includes('下午忙完一轮')&&sentence==='每天一杯，帮你增强免疫力。'?suggested[sentence]:''
 if(!caution&&hits.every(r=>r[0]==='大健康')&&(ordinary||supp)){
  if(supp&&/医生推荐|人人适用|老少皆宜|孕妇专用/.test(sentence))suggestion='选购前，请先核对产品标注的适宜和不适宜人群。'
  else if(supp&&/研究表明|临床证实|增强免疫力|改善睡眠/.test(sentence))suggestion='关于保健功能，请以该产品注册或备案的说明书为准。'
  else if(/见效|亲测有效|前后对比|患者自述/.test(sentence))suggestion='个人体验因人而异，不能作为效果保证。'
  else if(!suggestion&&ordinary)suggestion='选购前，可以先看看包装上的配料表。'
 }
 if(!suggestion&&!caution&&hits.length===1){
  const type=hits[0][1]
  if(type==='价格或排名依据不足'&&/最低价|最便宜/.test(sentence))suggestion='购买前请先核对实际价格。'
  if(type==='可能引导站外交易'&&/下单|转账|付款/.test(sentence))suggestion='请先核对商品或服务信息，再决定是否购买。'
  if(ordinary&&type==='普通食品涉及保健功能')suggestion='选购前，可以先看看包装上的配料表。'
 }
 found.push({start,end:start+sentence.length,sentence,hits,caution,suggestion,high:!caution&&hits.some(r=>r[3])})
 }
 return found
}
