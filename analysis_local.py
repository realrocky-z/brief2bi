"""Opt-in local classification and fixed-template publishing."""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path


def classify(data):
    from sklearn.compose import ColumnTransformer
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
    from sklearn.model_selection import train_test_split
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import FunctionTransformer, StandardScaler
    import numpy as np
    from collections import Counter

    rows, features, target = data["rows"], data["features"], data["target"]
    if not 20 <= len(rows) <= 10000 or not 1 <= len(features) <= 32:
        raise ValueError("需要 20–10000 行和 1–32 个数值特征。")
    if target in features or len(set(features)) != len(features):
        raise ValueError("请排除目标列和重复特征。")
    if any(type(i) is not int or i < 0 or i >= len(rows[0]) for i in [target, *features]):
        raise ValueError("列索引无效。")
    labels = [r[target] for r in rows]
    if any(v is None or not str(v).strip() for v in labels):
        raise ValueError("目标列存在空值。")
    y = [str(v) for v in labels]
    counts = Counter(y)
    if not 2 <= len(counts) <= 8 or min(counts.values()) < 5:
        raise ValueError("需要 2–8 类，每类至少 5 行。")
    X = np.asarray([[r[i] for i in features] for r in rows], dtype=float)
    if not np.isfinite(X).all():
        raise ValueError("请处理缺失值或非有限数值。")
    transforms = [("raw", StandardScaler(), list(range(len(features))))]
    # Iris course pipeline: length × width and length / width, fitted on train only.
    if data.get("iris"):
        if X.shape[1] != 4 or (X <= 0).any():
            raise ValueError("Iris 模式要求按萼长、萼宽、瓣长、瓣宽选择四个正数列。")
        for name, pair in [("sepal", [0, 1]), ("petal", [2, 3])]:
            derive = FunctionTransformer(lambda x: np.c_[x[:,0]*x[:,1], x[:,0]/x[:,1]])
            transforms.append((name, make_pipeline(derive, StandardScaler()), pair))
    model = make_pipeline(ColumnTransformer(transforms),
                          RandomForestClassifier(n_estimators=100, random_state=42, max_depth=20))
    a,b,c,d = train_test_split(X,y,test_size=.2,stratify=y,random_state=42)
    prediction = model.fit(a,c).predict(b)
    classes = sorted(counts)
    baseline = Counter(c).most_common(1)[0][0]
    return dict(train=len(a), test=len(b), classes=classes,
                accuracy=accuracy_score(d,prediction), baseline=d.count(baseline)/len(d),
                macroF1=f1_score(d,prediction,average="macro",zero_division=0),
                matrix=confusion_matrix(d,prediction,labels=classes).tolist())


def publish(payload):
    exe = shutil.which("quarto")
    if not exe:
        raise ValueError("未找到 Quarto，请安装并重新启动服务，或使用浏览器打印。")
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        shutil.copyfile(Path(__file__).with_name("brief.qmd"), root/"brief.qmd")
        (root/"facts.json").write_text(json.dumps(payload,ensure_ascii=False,allow_nan=False),encoding="utf8")
        job = subprocess.run([exe,"render","brief.qmd","--to","typst","--no-execute"],
                             cwd=root,capture_output=True,timeout=90)
        if job.returncode:
            raise ValueError("Quarto 出版失败，请检查 Typst 和字体。"+job.stderr.decode("utf8","replace")[-400:])
        return (root/"brief.pdf").read_bytes()
