<?php
function recipeId($id): string {
    if (!is_int($id) && !is_string($id)) return '';
    return preg_replace('/^demo-(1[3-8])$/D','$1',(string)$id);
}

function catalogRows($file) {
    global $pdo;
    $mysql=isset($pdo) && $pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
    $bytes=$mysql
        ? $pdo->query('SELECT payload FROM recipe_catalog WHERE id=1')->fetchColumn()
        : file_get_contents($file);
    return validateCatalog($bytes);
}

function validateCatalog(string $bytes) {
    $rows=json_decode($bytes,true,64,JSON_THROW_ON_ERROR);
    if (!is_array($rows) || array_values($rows)!==$rows) throw new RuntimeException('Invalid catalog');
    $ids=$slugs=[];
    foreach ($rows as $r) {
        if (!is_array($r) || !preg_match('/^(?:[1-9]\d*|demo-\d+)$/D',(string)($r['id']??'')) ||
            !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$r['slug']??'') ||
            isset($ids[$r['id']]) || isset($slugs[$r['slug']]) ||
            empty($r['title']) || empty($r['main_ingredients']) || empty($r['steps']) || empty($r['ingredient_tags']))
            throw new RuntimeException('Invalid recipe');
        $ids[$r['id']]=$slugs[$r['slug']]=true;
    }
    return $rows;
}
function recipeText($value, int $limit=250): string {
    if (!is_string($value) || strlen($value)>$limit || preg_match('/[\x00-\x1F|]/', $value)) {
        reject(422,'Periksa format teks resep.');
    }
    return trim($value);
}

function recipeLines($items, string $separator="\n"): array {
    if (is_string($items)) $items=explode($separator,str_replace("\r","",$items));
    if (!is_array($items) || array_values($items)!==$items) reject(422);
    $out=[];
    foreach ($items as $value) {
        $text=recipeText($value,2000);
        if ($text!=='') $out[]=$text;
    }
    return $out;
}

function catalogUpdate($file,$input) {
    global $pdo;
    $mysql=$pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
    $dir=dirname($file).'/.catalog-backups';
    if (!is_dir($dir) && !mkdir($dir,0700,true) && !is_dir($dir)) reject(503);
    $lock=fopen($dir.'/catalog.lock','c+');
    if (!$lock || !flock($lock,LOCK_EX)) reject(503);
    try {
        if ($mysql) {
            $pdo->beginTransaction();
            $current=$pdo->query('SELECT payload FROM recipe_catalog WHERE id=1 FOR UPDATE')->fetchColumn();
            $rows=validateCatalog($current);
        } else {
            $current=file_get_contents($file);
            $rows=validateCatalog($current);
        }
        $id=recipeId($input['id']??'0');
        if (!preg_match('/^(?:0|[1-9]\d*|demo-\d+)$/D',$id)) reject(422);
        $index=array_search($id,array_map('strval',array_column($rows,'id')),true);
        if ($id!=='0' && $index===false) reject(404);
        $action=$input['action']??'';
        if ($action==='delete' && $index!==false) {
            array_splice($rows,$index,1);
        } elseif (in_array($action,['save','add'],true)) {
            $r=$index===false?[]:$rows[$index];
            foreach (['title','category','description','difficulty','photo','slug'] as $key) {
                if (isset($input[$key])) $r[$key]=trim(field($input,$key,$key==='description'?2000:250));
            }
            foreach (['protein','nutrition_basis','nutrition_source'] as $key) {
                $value=array_key_exists($key,$input)?$input[$key]:($r[$key]??null);
                $text=recipeText($value??'',500);
                $r[$key]=$text===''?null:$text;
            }
            if ($r['protein']!==null && !preg_match('/^\d+(?:[.,]\d+)?\s*g$/iD',$r['protein'])) reject(422,'Tulis protein dalam gram, misalnya 4 g.');
            $r['cooking_tips']=recipeLines($input['cooking_tips']??$r['cooking_tips']??[]);
            $subs=$input['substitutions']??$r['substitutions']??[];
            if (!is_array($subs) || array_values($subs)!==$subs) reject(422);
            $r['substitutions']=[];
            foreach ($subs as $sub) {
                if (!is_array($sub) || !is_array($sub['alternatives']??null)) reject(422);
                $name=recipeText($sub['ingredient']??'');
                $choices=recipeLines($sub['alternatives']);
                if ($name==='' || !$choices || str_contains(implode('',$choices),',')) reject(422,'Periksa bahan dan alternatifnya.');
                $r['substitutions'][]=['ingredient'=>$name,'alternatives'=>$choices];
            }
            if (empty($r['title']) || empty($r['category'])) reject(422,'Nama dan kategori diperlukan.');
            $r['slug']=($r['slug']??'')?:trim(preg_replace('/[^a-z0-9]+/','-',strtolower($r['title'])),'-');
            if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$r['slug'])) reject(422,'Slug tidak valid.');
            foreach ($rows as $i=>$other) if ($i!==$index && $other['slug']===$r['slug']) reject(409,'Slug sudah digunakan.');
            $placeholder = preg_match('~^/public/images/resep-(?:lauk|tumis|sup|gorengan|sambal)\.svg$~D', $r['photo'] ?? '');
            if (!empty($r['photo']) && ((!$placeholder && !preg_match('~^/public/images/(?:recipes/[a-z0-9-]+\.webp|[\w.-]+\.(?:png|webp|jpe?g))$~iD',$r['photo'])) || !is_file(dirname(__DIR__).$r['photo']))) reject(422,'Foto harus tersedia di public/images.');
            foreach (['prep_time_minutes','servings','calories'] as $k) {
                $v=array_key_exists($k,$input)?$input[$k]:($r[$k]??null);
                if ($v===null || $v==='') { $r[$k]=null; continue; }
                $r[$k]=filter_var($v,FILTER_VALIDATE_INT,['options'=>['min_range'=>$k==='calories'?0:1]]);
                if ($r[$k]===false) reject(422);
            }
            $groups=$input['ingredient_groups']??null;
            if (is_string($groups)) $groups=json_decode($groups,true);
            if (!is_array($groups)) reject(422,'Periksa format kelompok bahan.');
            foreach (['main','seasonings','aromatics','ground_spices','extras'] as $key) {
                if (!is_array($groups[$key]??null) || array_values($groups[$key])!==$groups[$key]) reject(422);
                foreach ($groups[$key] as $i=>$item) {
                    if (!is_array($item)) reject(422);
                    $name=recipeText($item['name']??'',200);
                    $quantity=$item['quantity']??null;
                    $unit=recipeText($item['unit']??'',50);
                    $notes=recipeText($item['notes']??'',500);
                    if ($name==='' || ($quantity!==null && (!is_numeric($quantity) ||
                        !is_finite((float)$quantity) || (float)$quantity<=0))) reject(422,'Periksa nama dan takaran bahan.');
                    $groups[$key][$i]=['name'=>$name,'quantity'=>$quantity===null?null:$quantity+0,
                        'unit'=>$unit===''?null:$unit,'notes'=>$notes===''?null:$notes];
                }
            }
            $r['ingredient_groups']=$groups;
            $r['main_ingredients']=array_column($groups['main'],'name');
            $r['seasonings']=array_column(array_merge($groups['seasonings'],$groups['aromatics'],$groups['ground_spices'],$groups['extras']),'name');
            $r['steps']=recipeLines($input['steps']??[]);
            $r['ingredient_tags']=array_values(array_unique(recipeLines($input['ingredient_tags']??[],',')));
            $r['featured']=!empty($input['featured']);
            if (!$r['steps'] || !$r['main_ingredients'] || !$r['ingredient_tags'] || !$r['prep_time_minutes']) reject(422,'Lengkapi bahan, tag, durasi dan langkah.');
            if ($index===false) {
                $seq=$dir.'/sequence';
                $max=max(array_merge([18,(int)(is_file($seq)?file_get_contents($seq):0)],array_map('intval',array_column($rows,'id'))));
                $r['id']=$max+1;
                if (!file_put_contents($seq,(string)$r['id'])) reject(503);
                $rows[]=$r;
            } else $rows[$index]=$r;
        } else reject(422);
        $bytes=json_encode($rows,JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
        validateCatalog($bytes);
        $backup=$dir.'/'.date('Ymd-His').'-'.bin2hex(random_bytes(8)).'.json';
        if (file_put_contents($backup,$current)!==strlen($current)) throw new RuntimeException('Backup failed');
        $tmp=tempnam(dirname($file),'.catalog-');
        try {
            if (file_put_contents($tmp,$bytes)!==strlen($bytes)) throw new RuntimeException();
            validateCatalog(file_get_contents($tmp));
            if ($mysql) {
                $pdo->prepare('UPDATE recipe_catalog SET payload=? WHERE id=1')->execute([$bytes]);
                $pdo->commit();
            }
            if (!rename($tmp,$file)) {
                if (!$mysql) throw new RuntimeException();
                error_log('Katalog MySQL tersimpan, salinan darurat JSON gagal diperbarui.');
            }
        } finally { if (is_file($tmp)) unlink($tmp); }
    } finally {
        if ($mysql && $pdo->inTransaction()) $pdo->rollBack();
        fclose($lock);
    }
}
