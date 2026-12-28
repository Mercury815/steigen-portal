export const faultScopes={install:['install','followup'],repair:['repair','parts'],move:['relocation','shifting'],warranty:['warranty'],trade:['trade']};
export const exceptionCases=[
 {id:'calendar',group:'预约可用性',title:'日历查询故障',trigger:'点击模拟立即打开日历查询故障提示，区别于正常查询但没有时段。',message:'We couldn’t load the calendar. Please retry or contact Steigen for help.',recovery:'保留资料和原预约，提供重试和 WhatsApp 报障；重试成功后恢复选时。',outcome:'不创建预约、不更改原预约、不扣款，不显示没有下一步的空白日历。'},
 {id:'slot-taken',group:'预约可用性',title:'确认时时段被占用',trigger:'点击模拟立即打开时段占用提示；当前草稿的所选时段将不可用。',message:'This time was just taken. Your existing appointment, if any, is unchanged. No payment was collected. Please choose another date or time.',recovery:'返回日期选择，原时段不可选；重新选择后再次确认。',outcome:'不创建预约、不扣款；保留地址、联系人、备注和上传资料。'},
 {id:'no-slots',group:'预约可用性',title:'没有可用时段',trigger:'点击模拟立即打开无可用时段提示，不提交预约。',message:'No available times. Try another day or contact support.',recovery:'在提示中选择另一日期并恢复日历，原资料保留。',outcome:'不提交预约、不扣款；已填资料保留。'},
 {id:'payment',group:'支付',title:'首次付款失败',trigger:'点击模拟立即打开付款失败提示，不执行实际支付，无需先提交表单。',message:'Payment was not completed. No charge was made. Please try again.',recovery:'留在确认页，资料和报价保留；再次付款可正常完成。',outcome:'第一次不扣款、不生成预约；重试成功只生成一次付款和预约。'},
 {id:'timeout',group:'提交',title:'提交超时',trigger:'点击模拟立即打开提交超时提示，无需再点击提交。',message:'Booking timed out. No payment was collected and no booking was created. Please retry.',recovery:'保留原表单，点击确认重试。',outcome:'超时操作不创建预约、不扣款；重试不重复提交。'},
 {id:'partial',group:'提交',title:'搬家第二个预约失败',trigger:'点击模拟立即打开搬家第二阶段失败提示，仅适用于搬家业务。',message:'The second appointment could not be secured. The first slot has been released. No charge was made. Please choose again.',recovery:'回到日期选择重新核对两个预约，再确认。',outcome:'整组预约回滚；不留下单边预约，也不扣款。'},
 {id:'upload',group:'资料上传',title:'上传失败',trigger:'点击模拟立即打开上传失败提示，无需先选择文件。',message:'Upload failed. Please select the file again.',recovery:'再次选择同一个或其他文件；已成功上传的资料保留。',outcome:'失败文件不加入列表；不改变预约和付款状态。'}
];
export const isBookingType=type=>['install','followup','repair','relocation','shifting'].includes(type);
export const faultApplies=(state,type)=>!state.faultScope||faultScopes[state.faultScope]?.includes(type);
