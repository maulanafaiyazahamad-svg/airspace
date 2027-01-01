# where the photographs, the teacher and the results lie: never in the repo, they show people. NET_HOME=folder says another place
import os
S=os.path.join(os.environ.get('NET_HOME') or os.path.expanduser('~/.cache/shahzad-net'),''); os.makedirs(S,exist_ok=True)
