from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "runtime"))
import numpy as np
import onnxruntime as ort


class Checker:
    def __init__(self):
        vocab = (ROOT / "model/vocab.txt").read_text(encoding="utf-8").rstrip("\n").split("\n")
        self.ids = {word: i for i, word in enumerate(vocab)}
        self.words = vocab
        opt = ort.SessionOptions()
        opt.intra_op_num_threads = 4
        self.session = ort.InferenceSession(str(ROOT / "model/model.onnx"), opt,
                                            providers=["CPUExecutionProvider"])
        if self.session.get_outputs()[0].shape[-1] != len(vocab):
            raise ValueError("词表与模型输出维度不一致")

    def check(self, text):
        hits = []
        for part in re.finditer(r"[\u3400-\u9fff，。！？、；：‘’“”]{1,160}", text):
            chars = part.group()
            if not re.search(r"[\u3400-\u9fff]", chars):
                continue
            ids = [self.ids["[CLS]"], *(self.ids.get(c, self.ids["[UNK]"]) for c in chars), self.ids["[SEP]"]]
            tokens = np.array([ids], dtype=np.int64)
            inputs = {"input_ids": tokens, "attention_mask": np.ones_like(tokens),
                      "token_type_ids": np.zeros_like(tokens)}
            logits = self.session.run(None, {x.name: inputs[x.name] for x in self.session.get_inputs()})[0]
            for j, prediction in enumerate(logits[0, 1:len(chars)+1]):
                word = self.words[int(prediction.argmax())]
                orig = chars[j]
                if word != orig and re.fullmatch(r"[\u3400-\u9fff]", word) and re.fullmatch(r"[\u3400-\u9fff]", orig):
                    pos = len(text[:part.start()+j].encode("utf-16-le")) // 2
                    hits.append(dict(start=pos, end=pos+1, found=orig, fix=word))
        return hits


if __name__ == "__main__":
    model = Checker()
    for line in ["欢迎大家关住我们", "提高工作校率", "推动行业高质量法展", "感谢各位领导的只持",
                 "会议取得圆满成攻", "公司领到出席了本次会议", "我刚领到门票", "欢迎大家关注我们",
                 "今天讨论防水材料的施工工艺", "他只持有一张票", "卷材搭接宽度符合要求"]:
        print(line, model.check(line))
