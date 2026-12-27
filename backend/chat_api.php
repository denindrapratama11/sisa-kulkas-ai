<?php
require_once __DIR__.'/security.php';
$account = requireAccount();
requirePost();
$input = requestData();
$message = trim(field($input,'message',4000));
$history = $input['history'] ?? [];
$ingredients = $input['ingredients'] ?? [];
if (is_string($ingredients)) $ingredients = array_map('trim',explode(',',$ingredients));
if ($message==='' || !is_array($history) || !is_array($ingredients)
    || count($history)>6 || count($ingredients)>30) reject(422);
$turns = [];
foreach ($history as $turn) {
    if (!is_array($turn) || !in_array($turn['role']??null,['user','assistant'],true)) reject(422);
    $content = trim(field($turn,'content',4800));
    if ($content==='') reject(422);
    $turns[] = ['role'=>$turn['role'],'content'=>$content];
}
foreach ($ingredients as $name) {
    if (!is_string($name) || strlen($name)>100) reject(422);
}
throttle('chef-user',(string)$account['id'],10,60);
throttle('chef-ip',$_SERVER['REMOTE_ADDR']??'',40,60);
session_write_close();
header('Cache-Control: no-store');
$stream = ($input['stream']??false)===true;
if ($stream) {
    header('Content-Type: application/x-ndjson; charset=utf-8');
    header('X-Accel-Buffering: no');
    while (ob_get_level()>0 && @ob_end_flush()) {}
}
$memory=$input['memory']??null;
if ($memory!==null && (!is_array($memory) || strlen(json_encode($memory))>8192)) reject(422);
$port = (int)(getenv('SK_AI_PORT') ?: 8001);
$ch = curl_init("http://127.0.0.1:$port/api/chat");
$buffer = $reply = '';
$final = null;
curl_setopt_array($ch,[
    CURLOPT_POST=>true, CURLOPT_CONNECTTIMEOUT=>2, CURLOPT_TIMEOUT=>27,
    CURLOPT_PROXY=>'', CURLOPT_FAILONERROR=>true,
    CURLOPT_HTTPHEADER=>['Content-Type: application/json','X-Chef-Service: php'],
    CURLOPT_POSTFIELDS=>json_encode(['message'=>$message,'history'=>$turns,'ingredients'=>array_values($ingredients),'memory'=>$memory]),
    CURLOPT_WRITEFUNCTION=>function($ch,$chunk) use (&$buffer,&$reply,&$final,$stream){
        $buffer.=$chunk;
        while (($end=strpos($buffer,"\n"))!==false) {
            $event=json_decode(substr($buffer,0,$end),true);
            $buffer=substr($buffer,$end+1);
            if (isset($event['delta'])) {
                $reply.=$event['delta'];
                if ($stream) {
                    echo json_encode(['delta'=>$event['delta']])."\n";
                    flush();
                }
            } elseif (isset($event['error']) || !empty($event['done'])) {
                $final=$event;
            }
        }
        return connection_aborted()?0:strlen($chunk);
    }
]);
$ok=curl_exec($ch);
curl_close($ch);
if (!$ok || empty($final['done']) || trim($reply)==='') {
    $error=match ($final['error']??'') {
        'blocked'=>'Permintaan tidak dapat diproses. Coba ubah pertanyaanmu.',
        'catalog'=>'Katalog resep belum dapat dibaca. Coba lagi nanti.',
        default=>$reply!==''?'Jawaban terputus. Silakan coba lagi.':'Layanan Chef AI belum tersedia. Coba lagi nanti.'
    };
    if (!$stream) reject(503,$error);
    echo json_encode(['success'=>false,'message'=>$error])."\n";
    exit;
}
$result=['success'=>true,'source'=>$final['source'],'recommended_recipes'=>$final['recommended_recipes']];
$result['memory']=$final['memory']??null;
if ($stream) {
    echo json_encode($result+['done'=>true])."\n";
} else {
    respond(200,$result+['reply'=>$reply]);
}
