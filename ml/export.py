"""Saves the trained ring reader for the browser. Usage: export.py weights.pt out.onnx"""
import sys, torch
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from net import Net
class Out(torch.nn.Module):
    def __init__(s, n): super().__init__(); s.n = n
    def forward(s, x): return torch.sigmoid(s.n(x))
n = Net(); n.load_state_dict(torch.load(sys.argv[1])); n.eval()
torch.onnx.export(Out(n), (torch.zeros(1, 3, 288, 768),), sys.argv[2], input_names=['x'], output_names=['y'], opset_version=17, dynamo=False)
